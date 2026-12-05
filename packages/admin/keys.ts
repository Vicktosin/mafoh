/** API keys set in admin (encrypted in api_connections), cached for 60 s. Environment variables win if set. */
import { getDb, schema } from "@mafoh/db/client";
import { decrypt } from "./crypto";

const cache: { at: number; keys: Record<string, string> } = { at: 0, keys: {} };

export async function refreshKeys() {
  if (Date.now() - cache.at < 60_000) return cache.keys;
  try {
    const db = await getDb();
    const rows = await db.select().from(schema.apiConnections);
    cache.keys = Object.fromEntries(rows.map((r) => { try { return [r.key, decrypt(r.valueEnc)]; } catch { return [r.key, ""]; } }));
  } catch { /* keep the last good cache */ }
  cache.at = Date.now();
  return cache.keys;
}

/** Synchronous read of the last loaded key (call refreshKeys first in async code). */
export const cachedKey = (name: string) => cache.keys[name] || "";
