/** Business module: business profile (spec 9). */
import { eq } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";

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

export async function getBusiness(userId: string) {
  const db = await getDb();
  const [b] = await db.select().from(schema.businesses).where(eq(schema.businesses.userId, userId));
  return b ?? null;
}
