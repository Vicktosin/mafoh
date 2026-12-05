/**
 * Phone OTP (spec 14.4 /api/auth/otp). Codes are stored hashed, expire in 10 minutes,
 * allow 5 attempts, and are rate limited per phone. SMS goes through a provider adapter:
 * Termii when TERMII_API_KEY is set, otherwise the dev adapter logs the code.
 */
import { createHash, randomInt } from "node:crypto";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";

const TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_HOUR = 5;
const hash = (phone: string, code: string) => createHash("sha256").update(`${phone}:${code}:${process.env.SESSION_SECRET ?? "dev"}`).digest("hex");

/** Normalise a Nigerian number to +234XXXXXXXXXX. Returns null if invalid. */
export function normalisePhone(input: string): string | null {
  let d = String(input).replace(/\D/g, "");
  if (d.startsWith("234")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return d.length === 10 ? `+234${d}` : null;
}

/**
 * Test codes (any 6 digits) only when no SMS key is set AND we are not in production, unless a staging
 * server opts in explicitly with ALLOW_TEST_OTP=1. Production without an SMS key refuses to send codes.
 */
export const devOtpMode = () => !process.env.TERMII_API_KEY && (process.env.NODE_ENV !== "production" || process.env.ALLOW_TEST_OTP === "1");

export async function sendOtp(phone: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await db.select({ id: schema.otpCodes.id }).from(schema.otpCodes).where(and(eq(schema.otpCodes.phone, phone), gt(schema.otpCodes.createdAt, since)));
  if (recent.length >= MAX_SENDS_PER_HOUR) return { ok: false, error: "Too many codes sent. Please wait an hour and try again." };
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.insert(schema.otpCodes).values({ phone, codeHash: hash(phone, code), expiresAt: new Date(Date.now() + TTL_MS) });
  if (!process.env.TERMII_API_KEY && !devOtpMode()) return { ok: false, error: "Sign-in by SMS is not set up yet. Please try again later." };
  if (devOtpMode()) {
    console.info(`[mafoh dev] OTP for ${phone}: ${code} (any 6 digits are accepted in dev)`);
    return { ok: true };
  }
  const res = await fetch("https://api.ng.termii.com/api/sms/otp/send", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ api_key: process.env.TERMII_API_KEY, to: phone.replace("+", ""), from: process.env.TERMII_SENDER_ID ?? "Mafoh", channel: "dnd", type: "plain", sms: `Your Mafoh code is ${code}. It expires in 10 minutes.` }),
  }).catch(() => null);
  return res?.ok ? { ok: true } : { ok: false, error: "We could not send the code. Check the number and try again." };
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  if (!/^\d{6}$/.test(code)) return false;
  const db = await getDb();
  const [row] = await db.select().from(schema.otpCodes)
    .where(and(eq(schema.otpCodes.phone, phone), isNull(schema.otpCodes.usedAt), gt(schema.otpCodes.expiresAt, new Date())))
    .orderBy(desc(schema.otpCodes.createdAt)).limit(1);
  if (!row || row.attempts >= MAX_ATTEMPTS) return false;
  const good = devOtpMode() || row.codeHash === hash(phone, code);
  await db.update(schema.otpCodes).set(good ? { usedAt: new Date() } : { attempts: row.attempts + 1 }).where(eq(schema.otpCodes.id, row.id));
  return good;
}
