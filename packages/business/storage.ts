/**
 * Private file storage for business uploads. Files are only written and deleted, never served to anyone.
 * - Production: Supabase Storage, in a private bucket, when NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and
 *   SUPABASE_SERVICE_ROLE_KEY are set.
 *   The bucket (SUPABASE_BUCKET, default "business-uploads") is created as private on first use.
 * - Development: files on disk under .data/uploads (or STORAGE_DIR).
 * Hosting like Vercel has no lasting disk, so production must use Supabase Storage.
 */
import path from "node:path";
import { mkdir, writeFile, rm } from "node:fs/promises";

const safe = (s: string) => s.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);

/* ---------- Supabase Storage (REST, no extra package) ---------- */

const supa = () => {
  const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL)?.replace(/\/$/, ""), key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key, bucket: process.env.SUPABASE_BUCKET ?? "business-uploads" } : null;
};
const auth = (key: string) => ({ Authorization: `Bearer ${key}`, apikey: key });
const g = globalThis as unknown as { __mafohBucketReady?: Promise<void> };

/** Create the private bucket once per process; "already exists" is fine. */
function ensureBucket(s: NonNullable<ReturnType<typeof supa>>) {
  g.__mafohBucketReady ??= fetch(`${s.url}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...auth(s.key), "content-type": "application/json" },
    body: JSON.stringify({ id: s.bucket, name: s.bucket, public: false }),
  }).then(async (r) => {
    if (r.ok) return;
    const t = await r.text();
    if (!/already exists|Duplicate|409/i.test(`${r.status} ${t}`)) { g.__mafohBucketReady = undefined; throw new Error(`Storage bucket: ${r.status} ${t.slice(0, 200)}`); }
  });
  return g.__mafohBucketReady;
}

async function supaPut(s: NonNullable<ReturnType<typeof supa>>, key: string, bytes: Uint8Array, name: string) {
  await ensureBucket(s);
  const r = await fetch(`${s.url}/storage/v1/object/${s.bucket}/${key}`, {
    method: "POST",
    headers: { ...auth(s.key), "content-type": contentType(name), "x-upsert": "false" },
    body: bytes as BodyInit,
  });
  if (!r.ok) throw new Error(`Upload failed: ${r.status} ${(await r.text()).slice(0, 200)}`);
}

async function supaDeletePrefix(s: NonNullable<ReturnType<typeof supa>>, prefix: string) {
  for (;;) {
    const list = await fetch(`${s.url}/storage/v1/object/list/${s.bucket}`, {
      method: "POST",
      headers: { ...auth(s.key), "content-type": "application/json" },
      body: JSON.stringify({ prefix, limit: 100, offset: 0 }),
    });
    if (!list.ok) return; // no bucket or nothing stored yet
    const items = (await list.json()) as { name: string }[];
    if (!items.length) return;
    const r = await fetch(`${s.url}/storage/v1/object/${s.bucket}`, {
      method: "DELETE",
      headers: { ...auth(s.key), "content-type": "application/json" },
      body: JSON.stringify({ prefixes: items.map((i) => `${prefix}/${i.name}`) }),
    });
    if (!r.ok) throw new Error(`Delete failed: ${r.status}`);
    if (items.length < 100) return;
  }
}

function contentType(name: string) {
  const ext = name.toLowerCase().split(".").pop();
  return ({ csv: "text/csv", txt: "text/plain", pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xls: "application/vnd.ms-excel" } as Record<string, string>)[ext ?? ""] ?? "application/octet-stream";
}

/* ---------- local disk (development) ---------- */

const root = () => process.env.STORAGE_DIR ?? path.join(process.cwd(), ".data/uploads");

/* ---------- the two functions the app uses ---------- */

export async function putFile(businessId: string, name: string, bytes: Uint8Array): Promise<string> {
  const key = `${safe(businessId)}/${crypto.randomUUID()}-${safe(name)}`;
  const s = supa();
  if (s) { await supaPut(s, key, bytes, name); return key; }
  const full = path.join(root(), key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes);
  return key;
}

export async function deleteBusinessFiles(businessId: string) {
  const s = supa();
  if (s) return supaDeletePrefix(s, safe(businessId));
  await rm(path.join(root(), safe(businessId)), { recursive: true, force: true });
}
