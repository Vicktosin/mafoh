/** Identity module: users and consents. */
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { adminClient } from "./supabase";

export const CONSENT_VERSION = "2026-12";

export async function findUserByPhone(phone: string) {
  const db = await getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.phone, phone));
  return u ?? null;
}

export async function findUserByAuthId(authId: string) {
  const db = await getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.authId, authId));
  return u ?? null;
}

export async function findUserByEmail(email: string) {
  const db = await getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.email, email.trim().toLowerCase()));
  return u ?? null;
}

/** Link an existing account to its Supabase user (for example one made with a test login). */
export async function linkAuth(userId: string, authId: string | null, email: string) {
  const db = await getDb();
  await db.update(schema.users).set({ authId, email: email.trim().toLowerCase() }).where(eq(schema.users.id, userId));
}

/** Add or change the optional contact phone. */
export async function setPhone(userId: string, phone: string | null) {
  const db = await getDb();
  await db.update(schema.users).set({ phone }).where(eq(schema.users.id, userId));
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

export async function createUser(input: { authId: string | null; email: string; phone: string | null; name: string; goal?: string | null; marketing: { whatsapp: boolean; sms: boolean } }) {
  const db = await getDb();
  const [u] = await db.insert(schema.users).values({ authId: input.authId, email: input.email.trim().toLowerCase(), phone: input.phone, name: input.name, goal: input.goal ?? null }).returning();
  const consents = [
    { userId: u.id, type: "terms", version: CONSENT_VERSION },
    { userId: u.id, type: "data_processing", version: CONSENT_VERSION },
    ...(input.marketing.whatsapp ? [{ userId: u.id, type: "marketing_whatsapp", version: CONSENT_VERSION }] : []),
    ...(input.marketing.sms ? [{ userId: u.id, type: "marketing_sms", version: CONSENT_VERSION }] : []),
  ];
  await db.insert(schema.consents).values(consents);
  return u;
}

export async function marketingConsents(userId: string) {
  const db = await getDb();
  const rows = await db.select().from(schema.consents).where(eq(schema.consents.userId, userId));
  const on = (t: string) => rows.some((r) => r.type === t && !r.withdrawnAt);
  return { whatsapp: on("marketing_whatsapp"), sms: on("marketing_sms") };
}

/** Marketing opt-in is separate from the service consent and can be withdrawn anytime (NDPA). */
export async function setMarketingConsent(userId: string, channel: "whatsapp" | "sms", on: boolean) {
  const db = await getDb();
  const type = `marketing_${channel}`;
  if (on) await db.insert(schema.consents).values({ userId, type, version: CONSENT_VERSION });
  else await db.update(schema.consents).set({ withdrawnAt: new Date() }).where(and(eq(schema.consents.userId, userId), eq(schema.consents.type, type), isNull(schema.consents.withdrawnAt)));
}

/** Account deletion: the account is closed now and hard-deleted by the 30-day job (spec 14.8, LATER.md). */
export async function closeAccount(userId: string) {
  const db = await getDb();
  const [u] = await db.select({ authId: schema.users.authId }).from(schema.users).where(eq(schema.users.id, userId));
  // The Supabase login goes too, so the email can sign up again as a new person.
  if (u?.authId) {
    const admin = adminClient();
    if (admin) { const { error } = await admin.auth.admin.deleteUser(u.authId); if (error) console.error("Could not delete the Supabase user:", error.message); }
    else console.error("SUPABASE_SERVICE_ROLE_KEY is not set: the Supabase login of a closed account was not deleted.");
  }
  await db.update(schema.users).set({ deletedAt: new Date(), authId: null, phone: null, email: null, name: null }).where(eq(schema.users.id, userId));
}

export async function updateUser(id: string, p: { name?: string; prefs?: Record<string, unknown>; mode?: "business" | "career" }) {
  const db = await getDb();
  await db.update(schema.users).set(p).where(eq(schema.users.id, id));
}
