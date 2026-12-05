/** Identity module: users and consents. */
import { eq } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";

export const CONSENT_VERSION = "2026-12";

export async function findUserByPhone(phone: string) {
  const db = await getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.phone, phone));
  return u ?? null;
}

export async function findUserByRefCode(code: string) {
  const db = await getDb();
  const [u] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.refCode, code));
  return u ?? null;
}

export async function getUser(id: string) {
  const db = await getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, id));
  return u && !u.deletedAt ? u : null;
}

export async function createUser(input: { phone: string; name: string; goal?: string | null; marketing: { whatsapp: boolean; sms: boolean } }) {
  const db = await getDb();
  const [u] = await db.insert(schema.users).values({ phone: input.phone, name: input.name, goal: input.goal ?? null }).returning();
  const consents = [
    { userId: u.id, type: "terms", version: CONSENT_VERSION },
    { userId: u.id, type: "data_processing", version: CONSENT_VERSION },
    ...(input.marketing.whatsapp ? [{ userId: u.id, type: "marketing_whatsapp", version: CONSENT_VERSION }] : []),
    ...(input.marketing.sms ? [{ userId: u.id, type: "marketing_sms", version: CONSENT_VERSION }] : []),
  ];
  await db.insert(schema.consents).values(consents);
  return u;
}

export async function updateUser(id: string, p: { name?: string; prefs?: Record<string, unknown> }) {
  const db = await getDb();
  await db.update(schema.users).set(p).where(eq(schema.users.id, id));
}
