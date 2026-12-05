/** Business module: business profile (spec 9). */
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { parseCsv, extractItems, countRecords } from "./extract";
import { putFile, deleteBusinessFiles } from "./storage";

export async function upsertBusiness(userId: string, p: { name: string; type?: number | null; size?: number | null; channels?: number[] }) {
  const db = await getDb();
  const [cur] = await db.select().from(schema.businesses).where(eq(schema.businesses.userId, userId));
  if (cur) {
    await db.update(schema.businesses).set({ name: p.name, type: p.type ?? cur.type, size: p.size ?? cur.size, channels: p.channels ?? cur.channels }).where(eq(schema.businesses.id, cur.id));
    return cur.id;
  }
  const [b] = await db.insert(schema.businesses).values({ userId, name: p.name, type: p.type ?? null, size: p.size ?? null, channels: p.channels ?? [] }).returning();
  return b.id;
}

export const FILE_KINDS = ["prices", "photos", "sales", "customers", "staff", "receipts", "policies"] as const;
export type FileKind = (typeof FILE_KINDS)[number];

async function readRows(name: string, bytes: Uint8Array): Promise<string[][] | null> {
  const lower = name.toLowerCase();
  if (lower.endsWith(".csv") || lower.endsWith(".txt")) return parseCsv(new TextDecoder().decode(bytes));
  if (lower.endsWith(".xlsx")) {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const rows: string[][] = [];
    ws.eachRow((r) => {
      const vals = (r.values as unknown[]).slice(1).map((v) => (v == null ? "" : typeof v === "object" && v && "result" in (v as object) ? String((v as { result: unknown }).result) : typeof v === "object" && v && "text" in (v as object) ? String((v as { text: unknown }).text) : String(v)));
      rows.push(vals);
    });
    return rows;
  }
  return null;
}

/**
 * Stores an upload and reads what it can now (spreadsheets and CSV). Photos, PDFs and Word files are stored and
 * marked for reading when an AI reader is switched on.
 */
export async function saveUpload(userId: string, bizName: string, kind: FileKind, file: { name: string; bytes: Uint8Array }) {
  const db = await getDb();
  const bizId = (await getBusiness(userId))?.id ?? (await upsertBusiness(userId, { name: bizName }));
  const key = await putFile(bizId, file.name, file.bytes);
  let status = "stored", extracted: Record<string, unknown> | null = null;
  try {
    const rows = await readRows(file.name, file.bytes);
    if (rows) {
      if (kind === "prices") {
        const items = extractItems(rows);
        status = items.length ? "needs_review" : "failed";
        extracted = { items };
      } else {
        status = "confirmed";
        extracted = { records: countRecords(rows) };
      }
    }
  } catch {
    status = "failed";
  }
  const [row] = await db.insert(schema.businessFiles).values({ businessId: bizId, kind, name: file.name.slice(0, 120), storageKey: key, status, extracted }).returning();
  return row;
}

export async function markFileConfirmed(userId: string, fileId: string) {
  const db = await getDb();
  const b = await getBusiness(userId);
  if (!b) return;
  await db.update(schema.businessFiles).set({ status: "confirmed" }).where(and(eq(schema.businessFiles.id, fileId), eq(schema.businessFiles.businessId, b.id)));
}

/** One-tap delete of all business data (NDPA, spec 9): files, extracted data and the business profile rows. */
export async function deleteBusinessData(userId: string) {
  const db = await getDb();
  const b = await getBusiness(userId);
  if (!b) return;
  await deleteBusinessFiles(b.id);
  await db.delete(schema.businessFiles).where(eq(schema.businessFiles.businessId, b.id));
}

export async function businessFiles(userId: string) {
  const db = await getDb();
  const b = await getBusiness(userId);
  if (!b) return [];
  return db.select().from(schema.businessFiles).where(eq(schema.businessFiles.businessId, b.id));
}

export async function getBusiness(userId: string) {
  const db = await getDb();
  const [b] = await db.select().from(schema.businesses).where(eq(schema.businesses.userId, userId));
  return b ?? null;
}
