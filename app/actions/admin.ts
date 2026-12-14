"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { getDb, schema } from "@mafoh/db/client";
import { AdminError, adminPending, mark2fa, requireAdmin, type AdminRole } from "@mafoh/admin/auth";
import { decrypt, encrypt, newTotpSecret, otpauthUrl, verifyTotp } from "@mafoh/admin/crypto";
import * as api from "@mafoh/admin/api";
import * as pool from "@mafoh/admin/pool";

type R = { ok: true; data?: unknown } | { error: string };

async function run(roles: AdminRole[] | undefined, fn: (a: Awaited<ReturnType<typeof requireAdmin>>) => Promise<unknown>, path = "/admin"): Promise<R> {
  try {
    const a = await requireAdmin(roles);
    const data = await fn(a);
    revalidatePath(path, "layout");
    return { ok: true, data };
  } catch (e) {
    if (e instanceof ZodError) return { error: e.issues[0]?.message ?? "Check the fields." };
    if (e instanceof AdminError) return { error: e.message === "2fa" ? "Please confirm your 2FA code again." : e.message };
    console.error(e);
    return { error: "Something went wrong. Try again." };
  }
}

/* ---------- 2FA ---------- */
export async function start2faAction() {
  const u = await adminPending();
  if (!u) return { error: "Admins only." };
  if (u.totpSecretEnc) return { ok: true, enrolled: true };
  const secret = newTotpSecret();
  const db = await getDb();
  await db.update(schema.users).set({ totpSecretEnc: encrypt(`pending:${secret}`) }).where(eq(schema.users.id, u.id));
  return { ok: true, enrolled: false, secret, url: otpauthUrl(secret, u.email ?? u.phone ?? u.id) };
}

export async function verify2faAction(code: unknown) {
  const u = await adminPending();
  if (!u || !u.totpSecretEnc || typeof code !== "string") return { error: "Admins only." };
  const raw = decrypt(u.totpSecretEnc);
  const pending = raw.startsWith("pending:");
  const secret = pending ? raw.slice(8) : raw;
  if (!verifyTotp(secret, code.trim())) return { error: "That code is not right. Check the time on your phone and try again." };
  if (pending) {
    const db = await getDb();
    await db.update(schema.users).set({ totpSecretEnc: encrypt(secret) }).where(eq(schema.users.id, u.id));
  }
  await mark2fa(u.id);
  return { ok: true };
}

/* ---------- content ---------- */
export async function createLessonAction(level: string, input: unknown) { return run(["content_admin"], (a) => api.createLesson(a, level, input), "/admin/content"); }
export async function setLevelStatusAction(code: string, status: "draft" | "published") { return run(["content_admin"], (a) => api.setLevelStatus(a, code, status), "/admin/content"); }
export async function updateLessonAction(id: string, input: unknown) { return run(["content_admin"], (a) => api.updateLesson(a, id, input), "/admin/content"); }
export async function rollbackLessonAction(auditId: string) { return run(["content_admin"], (a) => api.rollbackLesson(a, auditId), "/admin/content"); }
export async function setVideoAction(id: string, input: unknown) { return run(["content_admin"], (a) => api.setLessonVideo(a, id, input), "/admin/content"); }
export async function setVideoUnavailableAction(lessonId: string, videoId: string, unavailable: boolean) { return run(["content_admin"], (a) => api.setVideoUnavailable(a, lessonId, videoId, unavailable), "/admin/content"); }
export async function removeLessonVideoAction(lessonId: string, segmentId: string) { return run(["content_admin"], (a) => api.removeLessonVideo(a, lessonId, segmentId), "/admin/content"); }
export async function saveQuestionAction(lessonId: string, input: unknown, qid?: string) { return run(["content_admin"], (a) => api.saveQuestion(a, lessonId, input, qid), "/admin/content"); }
export async function deleteQuestionAction(qid: string) { return run(["content_admin"], (a) => api.deleteQuestion(a, qid), "/admin/content"); }
export async function updateTemplateAction(kind: string, input: unknown) { return run(["content_admin"], (a) => api.updateTemplate(a, kind, input), "/admin/agents"); }

export async function updateMissionAction(id: string, input: unknown) { return run(["content_admin"], (a) => api.updateMission(a, id, input), "/admin/missions"); }

/* ---------- settings (super admin) ---------- */
export async function setSettingAction(key: string, value: unknown) { return run([], (a) => api.setSetting(a, key, value), "/admin/settings"); }
export async function setFlagAction(key: string, on: boolean) { return run([], (a) => api.setFlag(a, key, on), "/admin/settings"); }
export async function setPriceAction(product: string, kobo: number, active: boolean, extra: unknown = {}) { return run([], (a) => api.setPrice(a, product, kobo, active, extra), "/admin/settings"); }
export async function setApiKeyAction(key: string, value: string) { return run([], (a) => api.setApiKey(a, key, value), "/admin/settings"); }

/* ---------- learners ---------- */
export async function grantAccessAction(userId: string, reason: string) { return run(["support_admin"], (a) => api.grantAccess(a, userId, reason), "/admin/learners"); }
export async function setRoleAction(userId: string, role: string) { return run([], (a) => api.setRole(a, userId, role), "/admin/learners"); }

/* ---------- AI key pool (super admin) ---------- */
export async function addPoolKeyAction(input: unknown) { return run([], (a) => pool.addPoolKey(a, input), "/admin/ai-keys"); }
export async function updatePoolKeyAction(id: string, input: unknown) { return run([], (a) => pool.updatePoolKey(a, id, input), "/admin/ai-keys"); }
export async function deletePoolKeyAction(id: string) { return run([], (a) => pool.deletePoolKey(a, id), "/admin/ai-keys"); }
export async function testPoolKeyAction(id: string) { return run([], (a) => pool.testPoolKey(a, id), "/admin/ai-keys"); }
