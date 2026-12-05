"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getSession } from "@mafoh/identity/session";
import { FILE_KINDS, getBusiness, markFileConfirmed, saveUpload } from "@mafoh/business/server";
import { updateTwinBusiness } from "@mafoh/simulation/store";
import { latestAnswers } from "@mafoh/funnel/server";
import { setGuide } from "@mafoh/engagement/server";

const MAX = 10 * 1024 * 1024;
const OK_EXT = /\.(csv|txt|xlsx|pdf|docx|jpe?g|png|webp|heic|vcf)$/i;

async function seedFor(uid: string) {
  return { bizName: (await getBusiness(uid))?.name ?? "Your business", answers: (await latestAnswers(uid)) ?? {} };
}

export async function uploadAction(form: FormData) {
  const s = await getSession();
  if (!s) return { error: "Please log in." };
  const kind = z.enum(FILE_KINDS).safeParse(form.get("kind"));
  if (!kind.success) return { error: "Unknown upload." };
  const files = form.getAll("file").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 20);
  if (!files.length) return { error: "Choose a file first." };
  const out = [];
  for (const f of files) {
    if (f.size > MAX) return { error: `${f.name} is bigger than 10 MB.` };
    if (!OK_EXT.test(f.name)) return { error: `${f.name}: use a photo, PDF, spreadsheet (.xlsx) or CSV.` };
    const row = await saveUpload(s.uid, (await seedFor(s.uid)).bizName, kind.data, { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
    out.push({ id: row.id, name: row.name, status: row.status, extracted: row.extracted });
  }
  await setGuide(s.uid, { steps: { data: true } });
  revalidatePath("/data");
  return { ok: true, files: out };
}

const Item = z.object({ n: z.string().trim().min(1).max(80), p: z.number().int().min(1).max(100_000_000), stock: z.number().int().min(0).max(1_000_000).optional() });

/** Owner confirms the price list (from a file or typed). It becomes the business's prices and stock. */
export async function confirmPricesAction(items: unknown, fileId?: unknown) {
  const s = await getSession();
  const p = z.array(Item).min(1).max(200).safeParse(items);
  if (!s || !p.success) return { error: "Check the names and prices." };
  await updateTwinBusiness(s.uid, () => seedFor(s.uid), { items: p.data });
  if (typeof fileId === "string") await markFileConfirmed(s.uid, fileId);
  await setGuide(s.uid, { steps: { data: true } });
  revalidatePath("/data");
  return { ok: true };
}

const Info = z.object({ hours: z.string().trim().min(3).max(120), delivery: z.string().trim().min(3).max(200), fee: z.number().int().min(0).max(1_000_000), returns: z.string().trim().min(3).max(300) });

export async function saveInfoAction(raw: unknown) {
  const s = await getSession();
  const p = Info.safeParse(raw);
  if (!s || !p.success) return { error: "Fill in each field." };
  await updateTwinBusiness(s.uid, () => seedFor(s.uid), p.data);
  revalidatePath("/data");
  return { ok: true };
}
