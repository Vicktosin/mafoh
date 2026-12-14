/**
 * Billing module (spec 12). The only module that calls Paystack.
 * Entitlements are created ONLY from a verified payment (webhook charge.success or server verify),
 * idempotently by reference. Without PAYSTACK_SECRET_KEY the module runs in test mode: the pay
 * screen shows the prototype's test dialog, and "Payment goes through" goes through the same
 * verify path with a simulated success.
 *
 * Currencies: Nigerian buyers pay in naira (card, bank, USSD, transfer). Buyers outside Nigeria pay in US dollars by
 * card, also through Paystack (Mafoh is registered in Nigeria, so Stripe is not available). Dollar payments need
 * "international payments" and USD switched on in the Paystack dashboard, and a dollar price set in admin.
 * payments.amount_kobo holds the smallest unit of the payment's currency (kobo or cents).
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { getSetting } from "@mafoh/admin/settings";
import { markReferralPaid, unusedReferral } from "@mafoh/engagement/server";
import { currencyForPhone, localCurrencyForPhone } from "@mafoh/shared/countries";
import type { Currency } from "@mafoh/shared/format";

export type Product = "biz" | "biz_inst" | "career" | "career_inst" | "L1" | "L2" | "BL3" | "CL3";
/** Test payments only without a Paystack key AND outside production, unless staging opts in with ALLOW_TEST_PAYMENTS=1. */
export const testMode = () => !process.env.PAYSTACK_SECRET_KEY && (process.env.NODE_ENV !== "production" || process.env.ALLOW_TEST_PAYMENTS === "1");
/** Payments are possible at all: a live key, or test mode allowed. */
export const paymentsEnabled = () => !!process.env.PAYSTACK_SECRET_KEY || testMode();

export async function getPrice(product: Product) {
  const db = await getDb();
  const [p] = await db.select().from(schema.prices).where(and(eq(schema.prices.product, product), eq(schema.prices.active, true)));
  return p ?? null;
}

type PriceRow = typeof schema.prices.$inferSelect;
/** A product's price in one currency (smallest unit), or null if it is not sold in that currency. */
export function priceIn(p: PriceRow | null, currency: Currency) {
  if (!p) return null;
  if (currency === "USD") return p.amountUsdCents ? { amount: p.amountUsdCents, list: p.listUsdCents ?? null } : null;
  return { amount: p.amountKobo, list: p.listKobo ?? null };
}

async function phoneOf(userId: string) {
  const db = await getDb();
  const [u] = await db.select({ phone: schema.users.phone }).from(schema.users).where(eq(schema.users.id, userId));
  return u?.phone ?? null;
}

/** The currency a learner pays in by default: naira for a Nigerian phone number, US dollars otherwise. */
export async function defaultCurrency(userId: string): Promise<Currency> {
  return currencyForPhone(await phoneOf(userId));
}

/** The learner's own currency (from their phone's country code), for showing an estimate next to dollar prices. */
export async function localCurrencyOf(userId: string): Promise<string | null> {
  return localCurrencyForPhone(await phoneOf(userId));
}

export async function paidParts(userId: string, product: Product) {
  const db = await getDb();
  return db.select().from(schema.payments).where(and(eq(schema.payments.userId, userId), eq(schema.payments.product, product), eq(schema.payments.status, "success")));
}

/** Invite discount (admin settings referral.discount_kobo / referral.discount_usd_cents) on the first payment of an owner who signed up with an invite link. */
export async function referralDiscountKobo(userId: string, amount: number, currency: Currency = "NGN") {
  const db = await getDb();
  const paidBefore = await db.select({ id: schema.payments.id }).from(schema.payments).where(and(eq(schema.payments.userId, userId), eq(schema.payments.status, "success"))).limit(1);
  if (paidBefore.length || !(await unusedReferral(userId))) return 0;
  const off = await getSetting<number>(currency === "USD" ? "referral.discount_usd_cents" : "referral.discount_kobo").catch(() => 0);
  return Math.min(amount, off ?? 0);
}

export async function initPayment(userId: string, email: string | null, product: Product, callbackUrl: string, currency: Currency = "NGN") {
  if (!paymentsEnabled()) throw new Error("Payments are not set up");
  const price = await getPrice(product);
  if (!price) throw new Error("Unknown product");
  const cost = priceIn(price, currency);
  if (!cost) throw new Error("Not sold in this currency");
  const split = product === "biz_inst" || product === "career_inst";
  const done = split ? (await paidParts(userId, product)).length : 0;
  if (split && done >= price.parts) throw new Error("All instalments are paid");
  const reference = `MFH-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`.toUpperCase();
  const db = await getDb();
  const amountKobo = cost.amount - (await referralDiscountKobo(userId, cost.amount, currency));
  await db.insert(schema.payments).values({ userId, reference, product, part: done + 1, amountKobo, currency });
  if (testMode()) return { reference, amountKobo, currency, authorizationUrl: null as string | null, test: true };
  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ email: email ?? `${userId}@users.mafoh.app`, amount: amountKobo, reference, currency, callback_url: callbackUrl, metadata: { userId, product, part: done + 1 }, channels: currency === "USD" ? ["card"] : ["card", "bank", "ussd", "bank_transfer"] }),
  });
  const j = (await res.json()) as { status: boolean; data?: { authorization_url: string } };
  if (!j.status || !j.data) throw new Error("Paystack initialise failed");
  return { reference, amountKobo, currency, authorizationUrl: j.data.authorization_url, test: false };
}

/** Marks a payment successful and grants the entitlement. Safe to call more than once. */
async function grant(reference: string, raw: unknown) {
  const db = await getDb();
  const [p] = await db.select().from(schema.payments).where(eq(schema.payments.reference, reference));
  if (!p) return { ok: false as const, reason: "unknown_reference" };
  if (p.status !== "success") {
    await db.update(schema.payments).set({ status: "success", raw: raw as object, verifiedAt: new Date() }).where(eq(schema.payments.id, p.id));
  }
  // A bundle (paid in full, or any paid instalment) unlocks its entitlement. Unique source_payment makes this idempotent.
  const product = p.product === "biz_inst" ? "biz" : p.product === "career_inst" ? "career" : p.product;
  await db.insert(schema.entitlements).values({ userId: p.userId, product, sourcePayment: p.reference }).onConflictDoNothing();
  await markReferralPaid(p.userId);
  return { ok: true as const, product: p.product, amountKobo: p.amountKobo, currency: p.currency, userId: p.userId };
}

export async function markFailed(reference: string, raw: unknown) {
  const db = await getDb();
  await db.update(schema.payments).set({ status: "failed", raw: raw as object }).where(and(eq(schema.payments.reference, reference), eq(schema.payments.status, "initialised")));
}

/** Server-side verification (spec 12). In test mode, `simulate` decides the outcome. */
export async function verifyPayment(reference: string, simulate?: "success" | "failed") {
  if (testMode()) {
    if (simulate === "success") return grant(reference, { test: true });
    await markFailed(reference, { test: true });
    return { ok: false as const, reason: "failed" };
  }
  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } });
  const j = (await res.json()) as { status: boolean; data?: { status: string; amount: number; currency?: string; reference: string } };
  if (j.status && j.data?.status === "success") {
    const db = await getDb();
    const [p] = await db.select().from(schema.payments).where(eq(schema.payments.reference, reference));
    if (!p || p.amountKobo !== j.data.amount || (j.data.currency ?? "NGN") !== p.currency) return { ok: false as const, reason: "amount_mismatch" };
    return grant(reference, j.data);
  }
  if (j.data?.status === "failed" || j.data?.status === "abandoned") await markFailed(reference, j.data);
  return { ok: false as const, reason: j.data?.status ?? "unverified" };
}

export function verifyWebhookSignature(body: string, signature: string | null) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key || !signature) return false;
  const h = createHmac("sha512", key).update(body).digest("hex");
  const a = Buffer.from(h), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function handleWebhook(event: { event: string; data: { reference: string; amount: number; status: string; currency?: string } }) {
  if (event.event !== "charge.success") return { ok: true as const, ignored: true };
  const db = await getDb();
  const [p] = await db.select().from(schema.payments).where(eq(schema.payments.reference, event.data.reference));
  if (!p || p.amountKobo !== event.data.amount || (event.data.currency ?? "NGN") !== p.currency) return { ok: false as const, reason: "mismatch" };
  return grant(event.data.reference, event.data);
}

export async function paymentOwner(reference: string) {
  const db = await getDb();
  const [p] = await db.select({ userId: schema.payments.userId }).from(schema.payments).where(eq(schema.payments.reference, reference));
  return p?.userId ?? null;
}

export async function entitlementsOf(userId: string) {
  const db = await getDb();
  return db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, userId));
}

/** The agent builder and business tools: the full plan, or Level 3 (Apply it: your business) on its own. */
export async function hasBusinessPlan(userId: string) {
  return (await entitlementsOf(userId)).some((e) => (e.product === "biz" || e.product === "BL3") && (!e.endsAt || e.endsAt > new Date()));
}

/**
 * Level products a learner can buy one at a time. The "biz" plan (or its instalments) unlocks all of them; the "career"
 * plan unlocks Levels 1, 2 and career Level 3 (CL3).
 */
export const LEVEL_PRODUCTS = ["L1", "L2", "BL3", "CL3"] as const;
export const CAREER_LEVELS: LevelProduct[] = ["L1", "L2", "CL3"];
export type LevelProduct = (typeof LEVEL_PRODUCTS)[number];
/** Which levels a learner may open: true for every level, or the list of levels they bought. */
export type LevelAccess = true | LevelProduct[];

export async function levelAccess(userId: string): Promise<LevelAccess> {
  const now = new Date();
  const live = (await entitlementsOf(userId)).filter((e) => !e.endsAt || e.endsAt > now).map((e) => e.product);
  if (live.includes("biz")) return true;
  return LEVEL_PRODUCTS.filter((p) => live.includes(p) || (live.includes("career") && CAREER_LEVELS.includes(p)));
}

/** True when the access covers a level. */
export const canOpenLevel = (access: LevelAccess, code: string) => access === true || (access as string[]).includes(code);
