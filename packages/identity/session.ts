/**
 * Who is signed in (decision D3, revised December 2026): Supabase Auth.
 * getSession() returns the Mafoh account linked to the Supabase user (users.auth_id), so the rest of the app only
 * deals with Mafoh user ids. A closed account is never a session.
 *
 * Test logins: with no Supabase project set and outside production (or on a staging server with
 * ALLOW_TEST_LOGIN=1), a signed test cookie stands in for Supabase so development and the smoke test work offline.
 */
import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { serverClient, supabaseConfigured } from "./supabase";

const TEST = "mafoh_test_session";
const ANON = "mafoh_anon";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
  return new TextEncoder().encode((s ?? "dev-only-secret-change-me-dev-only-secret") + ":test-login");
}

export interface Session { uid: string; role: string }

/** Test logins: never with Supabase set up or in production, unless a staging server opts in. */
export const testLoginAllowed = () => process.env.ALLOW_TEST_LOGIN === "1" || (!supabaseConfigured() && process.env.NODE_ENV !== "production");

async function accountFor(where: ReturnType<typeof eq>): Promise<Session | null> {
  const db = await getDb();
  const [u] = await db.select({ id: schema.users.id, role: schema.users.role, deletedAt: schema.users.deletedAt }).from(schema.users).where(where);
  return u && !u.deletedAt ? { uid: u.id, role: u.role } : null;
}

/** The Supabase user id from the session cookie (verified by Supabase), or null. */
export const authUid = cache(async (): Promise<string | null> => {
  if (!supabaseConfigured()) return null;
  const { data } = await (await serverClient()).auth.getClaims();
  return typeof data?.claims?.sub === "string" ? data.claims.sub : null;
});

async function testSession(): Promise<Session | null> {
  if (!testLoginAllowed()) return null;
  const t = (await cookies()).get(TEST)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, secret(), { algorithms: ["HS256"] });
    return payload.sub ? accountFor(eq(schema.users.id, payload.sub)) : null;
  } catch { return null; }
}

/** The signed-in Mafoh account, once per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const sub = await authUid();
  if (sub) return accountFor(eq(schema.users.authId, sub));
  return testSession();
});

/** Test logins only (see testLoginAllowed). */
export async function createTestSession(uid: string) {
  if (!testLoginAllowed()) throw new Error("Test logins are switched off.");
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(uid).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(secret());
  (await cookies()).set(TEST, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE });
}

/** Sign out of Supabase on this device and drop any test login. */
export async function clearSession() {
  if (supabaseConfigured()) await (await serverClient()).auth.signOut({ scope: "local" }).catch(() => undefined);
  (await cookies()).delete(TEST);
}

/** Anonymous id for the Check-up before sign-up (decision D5). Call only from actions or route handlers. */
export async function ensureAnonId(): Promise<string> {
  const jar = await cookies();
  const cur = jar.get(ANON)?.value;
  if (cur && /^[0-9a-f-]{36}$/.test(cur)) return cur;
  const id = crypto.randomUUID();
  jar.set(ANON, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return id;
}

export async function getAnonId(): Promise<string | null> {
  const v = (await cookies()).get(ANON)?.value;
  return v && /^[0-9a-f-]{36}$/.test(v) ? v : null;
}
