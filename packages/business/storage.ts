/**
 * Private file storage for business uploads. Development: files on disk under .data/uploads (never served).
 * Production: set STORAGE_DIR to a mounted private volume, or replace with an S3-compatible adapter (Supabase Storage
 * or Cloudflare R2) behind the same two functions.
 */
import path from "node:path";
import { mkdir, writeFile, rm } from "node:fs/promises";

const root = () => process.env.STORAGE_DIR ?? path.join(process.cwd(), ".data/uploads");
const safe = (s: string) => s.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);

export async function putFile(businessId: string, name: string, bytes: Uint8Array): Promise<string> {
  const key = `${safe(businessId)}/${crypto.randomUUID()}-${safe(name)}`;
  const full = path.join(root(), key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes);
  return key;
}

export async function deleteBusinessFiles(businessId: string) {
  await rm(path.join(root(), safe(businessId)), { recursive: true, force: true });
}
