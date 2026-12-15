"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { clearSession, getSession } from "@mafoh/identity/session";
import { closeAccount, setMarketingConsent, updateUser } from "@mafoh/identity/users";
import { deleteBusinessData, upsertBusiness, getBusiness } from "@mafoh/business/server";
import { deleteTwin, updateTwinBusiness } from "@mafoh/simulation/store";
import { deleteRunData } from "@mafoh/harness/service";
import { latestAnswers } from "@mafoh/funnel/server";

export async function saveProfileAction(raw: unknown) {
  const s = await getSession();
  const p = z.object({ name: z.string().trim().min(1).max(40), bizName: z.string().trim().min(1).max(60) }).safeParse(raw);
  if (!s || !p.success) return { error: String((raw as { name?: unknown })?.name ?? "").trim() ? "Add your business name." : "Add your first name." };
  await updateUser(s.uid, { name: p.data.name });
  await upsertBusiness(s.uid, { name: p.data.bizName });
  await updateTwinBusiness(s.uid, async () => ({ bizName: p.data.bizName, answers: (await latestAnswers(s.uid)) ?? {} }), { bizName: p.data.bizName });
  revalidatePath("/profile");
  return { ok: true };
}

export async function savePrefsAction(raw: unknown) {
  const s = await getSession();
  const p = z.object({ theme: z.enum(["light", "dark"]).optional(), lowdata: z.boolean().optional(), sound: z.boolean().optional(), notif: z.boolean().optional(), cheers: z.boolean().optional() }).safeParse(raw);
  if (!s || !p.success) return { ok: false };
  await updateUser(s.uid, { prefs: p.data });
  return { ok: true };
}

export async function consentAction(channel: unknown, on: unknown) {
  const s = await getSession();
  const p = z.object({ channel: z.enum(["whatsapp", "sms"]), on: z.boolean() }).safeParse({ channel, on });
  if (!s || !p.success) return { ok: false };
  await setMarketingConsent(s.uid, p.data.channel, p.data.on);
  return { ok: true };
}

/** One-tap delete of business data (NDPA, spec 9): files, extracted data, the saved business, runs and events. */
export async function deleteBusinessDataAction() {
  const s = await getSession();
  if (!s) return { ok: false };
  await deleteBusinessData(s.uid);
  await deleteRunData(s.uid);
  await deleteTwin(s.uid);
  revalidatePath("/profile");
  return { ok: true, biz: !!(await getBusiness(s.uid)) };
}

export async function deleteAccountAction() {
  const s = await getSession();
  if (!s) return { ok: false };
  await deleteBusinessData(s.uid);
  await deleteRunData(s.uid);
  await deleteTwin(s.uid);
  await closeAccount(s.uid);
  await clearSession();
  return { ok: true };
}
