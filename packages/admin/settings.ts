/** Typed settings and feature flags (admin module). Admin screens write these; code reads them here. */
import { eq } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { DEFAULT_FLAGS, DEFAULT_SETTINGS } from "@mafoh/db/seed-data";

export async function getSetting<T>(key: string): Promise<T> {
  const db = await getDb();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, key));
  return (row?.value ?? DEFAULT_SETTINGS[key]) as T;
}

export async function getFlag(key: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.select().from(schema.featureFlags).where(eq(schema.featureFlags.key, key));
  return Boolean(row?.value ?? DEFAULT_FLAGS[key] ?? false);
}
