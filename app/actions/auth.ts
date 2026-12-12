"use server";
/**
 * Sign-in (decision D3, revised December 2026): the browser signs in with Supabase Auth (email and password, or
 * Google). These actions then link the Supabase user to a Mafoh account and save what the sign-up page collected.
 */
import { z } from "zod";
import { cookies } from "next/headers";
import { normalisePhone } from "@mafoh/identity/phone";
import { clearSession, createTestSession, getAnonId, getSession, testLoginAllowed } from "@mafoh/identity/session";
import { authUser } from "@mafoh/identity/supabase";
import { createUser, findUserByEmail, findUserByPhone, findUserByRefCode, getUser, linkAuth, setPhone } from "@mafoh/identity/users";
import { recordReferral } from "@mafoh/engagement/server";
import { promoteIfListedAdmin } from "@mafoh/admin/auth";
import { attachCheckups } from "@mafoh/funnel/server";
import { getBusiness, upsertBusiness } from "@mafoh/business/server";

type R = { ok: true; created?: boolean } | { error: string };
const PHONE_ERR = "Check your phone number: pick your country, then type your number, like 803 000 0000 in Nigeria. Or leave it empty.";

const Profile = z.object({
  name: z.string().trim().max(40).optional(),
  bizName: z.string().trim().max(60).optional(),
  phone: z.string().max(40).optional(),
  goal: z.string().max(20).nullable().optional(),
  answers: z.object({ type: z.number().int().nullable().optional(), size: z.number().int().nullable().optional(), channels: z.array(z.number().int()).optional() }).optional(),
  waOptIn: z.boolean().optional(), smsOptIn: z.boolean().optional(),
});

/** The optional contact phone: empty is fine, a typed number must be valid and not used by another account. */
async function contactPhone(raw: string | undefined, uid: string | null): Promise<{ phone: string | null } | { error: string }> {
  const digits = (raw ?? "").replace(/^\+\d{1,3}\s*/, "").replace(/\D/g, "");
  if (!digits) return { phone: null };
  const phone = normalisePhone(raw!);
  if (!phone) return { error: PHONE_ERR };
  const other = await findUserByPhone(phone);
  if (other && other.id !== uid && !other.deletedAt) return { error: "This phone number is already on another Mafoh account. Use a different one or leave it empty." };
  return { phone };
}

/**
 * After sign-in or sign-up: make sure the signed-in person has a Mafoh account, then save the sign-up details
 * (business, Check-up answers, invite, consents). Safe to call more than once.
 */
export async function completeSignupAction(raw: unknown): Promise<R> {
  const p = Profile.safeParse(raw ?? {});
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check your details." };
  const d = p.data;
  let s = await getSession();
  let created = false;
  let email: string | null = null;

  if (!s) {
    const au = await authUser();
    if (!au?.email) return { error: "Please sign in first." };
    email = au.email.toLowerCase();
    const existing = await findUserByEmail(email);
    if (existing && !existing.deletedAt) {
      if (existing.authId && existing.authId !== au.id) return { error: "This email is already on another Mafoh account. Log in with that account." };
      // Only a confirmed email may take over an existing account.
      if (!au.email_confirmed_at) return { error: "Confirm your email first: enter the code we sent you, or tap the link in the email." };
      await linkAuth(existing.id, au.id, email);
      s = { uid: existing.id, role: existing.role };
    } else {
      const ph = await contactPhone(d.phone, null);
      if ("error" in ph) return ph;
      const meta = au.user_metadata as { full_name?: string; name?: string } | undefined;
      const name = (d.name || meta?.full_name || meta?.name || email.split("@")[0]).slice(0, 40);
      const u = await createUser({ authId: au.id, email, phone: ph.phone, name, goal: d.goal ?? null, marketing: { whatsapp: !!d.waOptIn, sms: !!d.smsOptIn && !!ph.phone } });
      s = { uid: u.id, role: u.role };
      created = true;
    }
  }

  const u = await getUser(s.uid);
  if (!u) return { error: "This account is closed." };
  email ??= u.email;
  if (!created && d.phone && !u.phone) {
    const ph = await contactPhone(d.phone, u.id);
    if ("error" in ph) return ph;
    if (ph.phone) await setPhone(u.id, ph.phone);
  }
  if (d.bizName && !(await getBusiness(u.id))) await upsertBusiness(u.id, { name: d.bizName, type: d.answers?.type ?? null, size: d.answers?.size ?? null, channels: d.answers?.channels });
  await promoteIfListedAdmin(u.id, email);
  const anon = await getAnonId();
  if (anon) await attachCheckups(anon, u.id);
  if (created) {
    const ref = (await cookies()).get("mafoh_ref")?.value;
    if (ref) { const inviter = await findUserByRefCode(ref); if (inviter && inviter.id !== u.id) await recordReferral(inviter.id, u.id); }
  }
  return { ok: true, created };
}

/** After logging in: where to go next. A Supabase user with no Mafoh account yet finishes sign-up first. */
export async function afterSignInAction(): Promise<{ next: string } | { error: string }> {
  const s = await getSession();
  if (s) {
    const u = await getUser(s.uid);
    await promoteIfListedAdmin(s.uid, u?.email ?? null);
    return { next: "/home" };
  }
  return (await authUser()) ? { next: "/signup/finish" } : { error: "We could not sign you in. Try again." };
}

/** Development and staging only (see testLoginAllowed): sign in by email without Supabase. */
export async function testLoginAction(emailRaw: unknown, nameRaw?: unknown): Promise<R> {
  if (!testLoginAllowed()) return { error: "Test logins are switched off." };
  const email = z.email().safeParse(String(emailRaw ?? "").trim().toLowerCase());
  if (!email.success) return { error: "Enter a valid email address." };
  let u = await findUserByEmail(email.data);
  if (u?.deletedAt) return { error: "This account is closed." };
  if (!u) u = await createUser({ authId: null, email: email.data, phone: null, name: String(nameRaw ?? "").trim().slice(0, 40) || email.data.split("@")[0], marketing: { whatsapp: false, sms: false } });
  await createTestSession(u.id);
  return { ok: true };
}

/** Lets the sign-in pages show the test login when Supabase is not set up. */
export async function authModeAction() {
  return { test: testLoginAllowed() };
}

export async function logoutAction() {
  await clearSession();
}

export async function whoAmI() {
  const s = await getSession();
  return s ? { uid: s.uid, role: s.role } : null;
}
