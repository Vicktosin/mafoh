"use server";
import { z } from "zod";
import { normalisePhone, sendOtp, verifyOtp, devOtpMode } from "@mafoh/identity/otp";
import { createSession, clearSession, getAnonId, getSession } from "@mafoh/identity/session";
import { cookies } from "next/headers";
import { createUser, findUserByPhone, findUserByRefCode } from "@mafoh/identity/users";
import { recordReferral } from "@mafoh/engagement/server";
import { promoteIfListedAdmin } from "@mafoh/admin/auth";
import { attachCheckups } from "@mafoh/funnel/server";
import { upsertBusiness } from "@mafoh/business/server";

type R = { ok: true; dev?: boolean } | { error: string };

export async function sendCodeAction(phoneRaw: unknown, purpose: "signup" | "login"): Promise<R> {
  const phone = normalisePhone(String(phoneRaw ?? ""));
  if (!phone) return { error: "Enter a phone number with 10 digits, like 803 000 0000." };
  const existing = await findUserByPhone(phone);
  if (purpose === "login" && !existing) return { error: "We could not find an account with this number. Take the free Check-up or start for your career to sign up." };
  if (purpose === "signup" && existing) return { error: "This number already has an account. Log in instead." };
  const r = await sendOtp(phone);
  return r.ok ? { ok: true, dev: devOtpMode() } : { error: r.error };
}

const Signup = z.object({
  phone: z.string(), code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code."),
  name: z.string().trim().min(1, "Add your first name.").max(40),
  bizName: z.string().trim().max(60).optional(),
  biz: z.boolean(),
  goal: z.string().max(20).nullable(),
  answers: z.object({ type: z.number().int().nullable().optional(), size: z.number().int().nullable().optional(), channels: z.array(z.number().int()).optional() }).optional(),
  waOptIn: z.boolean(), smsOptIn: z.boolean(),
});

export async function signupAction(raw: unknown): Promise<R> {
  const p = Signup.safeParse(raw);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check your details." };
  const d = p.data;
  if (d.biz && !d.bizName) return { error: "Add your business name." };
  const phone = normalisePhone(d.phone);
  if (!phone) return { error: "Enter a phone number with 10 digits, like 803 000 0000." };
  if (!(await verifyOtp(phone, d.code))) return { error: "That code is not right or has expired. Try again or resend it." };
  if (await findUserByPhone(phone)) return { error: "This number already has an account. Log in instead." };
  const u = await createUser({ phone, name: d.name, goal: d.goal, marketing: { whatsapp: d.waOptIn, sms: d.smsOptIn } });
  if (d.bizName) await upsertBusiness(u.id, { name: d.bizName, type: d.answers?.type ?? null, size: d.answers?.size ?? null, channels: d.answers?.channels });
  await promoteIfListedAdmin(u.id, phone);
  const anon = await getAnonId();
  if (anon) await attachCheckups(anon, u.id);
  const ref = (await cookies()).get("mafoh_ref")?.value;
  if (ref) { const inviter = await findUserByRefCode(ref); if (inviter) await recordReferral(inviter.id, u.id); }
  await createSession({ uid: u.id, role: u.role });
  return { ok: true };
}

export async function loginAction(phoneRaw: unknown, codeRaw: unknown): Promise<R> {
  const phone = normalisePhone(String(phoneRaw ?? ""));
  if (!phone) return { error: "Enter a phone number with 10 digits." };
  if (!/^\d{6}$/.test(String(codeRaw))) return { error: "Enter the 6-digit code." };
  const u = await findUserByPhone(phone);
  if (!u || u.deletedAt) return { error: "We could not find an account with this number." };
  if (!(await verifyOtp(phone, String(codeRaw)))) return { error: "That code is not right or has expired." };
  await promoteIfListedAdmin(u.id, phone);
  await createSession({ uid: u.id, role: u.role });
  return { ok: true };
}

export async function logoutAction() {
  await clearSession();
}

export async function whoAmI() {
  const s = await getSession();
  return s ? { uid: s.uid, role: s.role } : null;
}
