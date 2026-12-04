/**
 * Sessions and anonymous ids (decision D3). Signed HS256 cookies; server only.
 */
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const SESSION = "mafoh_session";
const ANON = "mafoh_anon";
const MAX_AGE = 60 * 60 * 24 * 60; // 60 days

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
  return new TextEncoder().encode(s ?? "dev-only-secret-change-me-dev-only-secret");
}

export interface Session { uid: string; role: string }

export async function createSession(s: Session) {
  const token = await new SignJWT({ role: s.role }).setProtectedHeader({ alg: "HS256" }).setSubject(s.uid).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(secret());
  (await cookies()).set(SESSION, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE });
}

export async function readSessionToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload.sub ? { uid: payload.sub, role: String(payload.role ?? "learner") } : null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  return readSessionToken((await cookies()).get(SESSION)?.value);
}

export async function clearSession() {
  (await cookies()).delete(SESSION);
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

export const SESSION_COOKIE = SESSION;
