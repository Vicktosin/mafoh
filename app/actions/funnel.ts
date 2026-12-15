"use server";
import { z } from "zod";
import { ensureAnonId, getSession } from "@mafoh/identity/session";
import * as funnel from "@mafoh/funnel/server";
import { updateUser } from "@mafoh/identity/users";

const idx = z.number().int().min(0).max(30);
const Answers = z.object({
  type: idx.optional(), size: idx.optional(), channels: z.array(idx).max(20).optional(), volume: idx.optional(),
  time: z.array(idx).max(3).optional(), prices: idx.optional(), posts: idx.optional(), ai: idx.optional(),
  problem: z.string().max(1200).optional(), about: z.string().max(1200).optional(), ideal: z.string().max(1200).optional(), typeOther: z.string().max(120).optional(), timeOther: z.string().max(120).optional(), voice: z.boolean().optional(),
});
const Utm = z.record(z.string().max(40), z.string().max(200)).optional();
const Goal = z.enum(["grow", "struggling", "replying", "understand", "easier", "automate", "worried", "other"]).nullable();

/** Save Check-up answers (anonymous allowed). Returns the checkup id. */
export async function saveCheckupAction(raw: unknown, utmRaw?: unknown): Promise<{ id: string } | { error: string }> {
  const a = Answers.safeParse(raw), u = Utm.safeParse(utmRaw);
  if (!a.success || !u.success) return { error: "Invalid answers" };
  try {
    const session = await getSession();
    const anonId = session ? null : await ensureAnonId();
    const id = await funnel.saveCheckup({ anonId, userId: session?.uid ?? null, answers: a.data, utm: u.data });
    return { id };
  } catch {
    return { error: "We could not save your answers. Check your connection." };
  }
}

export async function completeCheckupAction(checkupId: unknown, goal: unknown): Promise<{ mapId: string } | { error: string }> {
  const id = z.string().uuid().safeParse(checkupId), g = Goal.safeParse(goal ?? null);
  if (!id.success || !g.success) return { error: "Invalid request" };
  try {
    return { mapId: await funnel.completeCheckup(id.data, g.data) };
  } catch {
    return { error: "We could not build your map. Try again." };
  }
}

export async function imagineAction(checkupId: unknown, name: unknown, jobs: unknown) {
  const p = z.object({ checkupId: z.string().uuid().nullable(), name: z.string().trim().min(1).max(16), jobs: z.array(z.string().max(20)).min(1).max(12) }).safeParse({ checkupId: checkupId ?? null, name, jobs });
  if (!p.success) return { error: "Invalid request" };
  await funnel.saveImagined(p.data.checkupId, p.data.name, p.data.jobs).catch(() => null);
  return { ok: true };
}

export async function waitlistAction(contact: unknown, goal: unknown, note: unknown, consent: unknown) {
  const p = z.object({ contact: z.string().trim().min(5).max(120), goal: z.string().max(20).nullable(), note: z.string().max(600).nullable(), consent: z.literal(true) }).safeParse({ contact, goal: goal ?? null, note: note ?? null, consent });
  if (!p.success) return { error: "Add your phone number or email and tick the box." };
  await funnel.joinWaitlist(p.data.contact, p.data.goal, p.data.note);
  return { ok: true };
}

const CareerAnswersZ = z.object({
  role: idx.optional(), tasks: z.array(idx).max(6).optional(), common: z.array(idx).max(7).optional(), tools: z.array(idx).max(12).optional(),
  hours: idx.optional(), ai: idx.optional(), want: idx.optional(), about: z.string().max(1200).optional(), problem: z.string().max(1200).optional(),
  industry: idx.optional(), industryOther: z.string().max(80).optional(), companyDo: z.string().max(600).optional(), workday: z.string().max(1200).optional(),
});

/** Save the career Check-up (anonymous allowed) and, when signed in, put the account on the career path. */
export async function saveCareerAction(raw: unknown, company?: unknown): Promise<{ id: string } | { error: string }> {
  const a = CareerAnswersZ.safeParse(raw), c = z.string().trim().max(60).optional().safeParse(company ?? undefined);
  if (!a.success || !c.success) return { error: "Invalid answers" };
  try {
    const session = await getSession();
    const anonId = session ? null : await ensureAnonId();
    const id = await funnel.saveCareer({ anonId, userId: session?.uid ?? null, answers: a.data, company: c.data });
    if (session) await updateUser(session.uid, { mode: "career" });
    return { id };
  } catch {
    return { error: "We could not save your answers. Check your connection." };
  }
}

/** Which path the signed-in learner is on (business owners or careers). */
export async function setTrackAction(track: unknown) {
  const t = z.enum(["business", "career"]).safeParse(track);
  const s = await getSession();
  if (!t.success || !s) return { ok: false };
  await updateUser(s.uid, { mode: t.data });
  return { ok: true };
}
