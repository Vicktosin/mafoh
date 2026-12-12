/**
 * Admin access (spec 2, 13): role checks on the server for every request, 2FA for people, and a token for the
 * content AI agent (Admin MCP). Every admin write goes through packages/admin/api.ts, which audits it.
 */
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { getSession } from "@mafoh/identity/session";

export type AdminRole = "super_admin" | "content_admin" | "support_admin" | "analyst" | "content_agent";
export const ADMIN_ROLES: AdminRole[] = ["super_admin", "content_admin", "support_admin", "analyst"];
export interface Actor { id: string | null; kind: "human" | "agent"; role: AdminRole }

export class AdminError extends Error { constructor(public status: 401 | 403, message: string) { super(message); } }

const TWOFA = "mafoh_admin2fa";
const secret = () => new TextEncoder().encode((process.env.SESSION_SECRET ?? "dev-only-secret-change-me-dev-only-secret") + ":2fa");

export async function mark2fa(userId: string) {
  const t = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(userId).setIssuedAt().setExpirationTime("12h").sign(secret());
  (await cookies()).set(TWOFA, t, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 12 * 3600 });
}

async function has2fa(userId: string) {
  const t = (await cookies()).get(TWOFA)?.value;
  if (!t) return false;
  try { const { payload } = await jwtVerify(t, secret(), { algorithms: ["HS256"] }); return payload.sub === userId; } catch { return false; }
}

/** For admin pages and actions. Throws AdminError; pages turn it into a redirect. */
export async function requireAdmin(allowed: AdminRole[] = ADMIN_ROLES): Promise<Actor & { id: string }> {
  const s = await getSession();
  if (!s) throw new AdminError(401, "Please log in.");
  const db = await getDb();
  const [u] = await db.select({ role: schema.users.role, deletedAt: schema.users.deletedAt }).from(schema.users).where(eq(schema.users.id, s.uid));
  const role = u?.role as AdminRole;
  if (!u || u.deletedAt || !ADMIN_ROLES.includes(role)) throw new AdminError(403, "Admins only.");
  if (!(await has2fa(s.uid))) throw new AdminError(401, "2fa");
  if (!allowed.includes(role) && role !== "super_admin") throw new AdminError(403, "Your role cannot do this.");
  return { id: s.uid, kind: "human", role };
}

/** Signed-in admin who has not passed 2FA yet (for the 2FA page itself). */
export async function adminPending() {
  const s = await getSession();
  if (!s) return null;
  const db = await getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, s.uid));
  return u && !u.deletedAt && ADMIN_ROLES.includes(u.role as AdminRole) ? u : null;
}

/** The content AI agent (Admin MCP): bearer token from ADMIN_MCP_TOKEN, role content_agent, drafts only. */
export function agentActor(authHeader: string | null): Actor | null {
  const tok = process.env.ADMIN_MCP_TOKEN;
  if (!tok || tok.length < 24) return null;
  return authHeader === `Bearer ${tok}` ? { id: null, kind: "agent", role: "content_agent" } : null;
}

/** First super admin: emails listed in ADMIN_EMAILS (comma separated) are promoted at sign-in. */
export async function promoteIfListedAdmin(userId: string, email: string | null) {
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (!email || !list.includes(email.trim().toLowerCase())) return;
  const db = await getDb();
  const [u] = await db.select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, userId));
  if (u?.role === "learner") await db.update(schema.users).set({ role: "super_admin" }).where(eq(schema.users.id, userId));
}
