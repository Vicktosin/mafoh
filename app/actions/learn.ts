"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getSession } from "@mafoh/identity/session";
import { hasBusinessPlan } from "@mafoh/billing/server";
import { PLACE, scorePlacement, type LevelCode } from "@mafoh/learning/content";
import { answerQuestion, lessonFor, saveProgress, savePlacement, getPlacement, challengeFor, submitChallenge } from "@mafoh/learning/server";
import { touchStreak, addToolkit } from "@mafoh/engagement/server";

const Code = z.enum(["L1", "L2", "BL3"]);

export async function placementAction(raw: unknown) {
  const s = await getSession();
  const p = z.record(z.string(), z.union([z.number().int().min(0).max(10), z.array(z.number().int().min(0).max(10))])).safeParse(raw);
  if (!s || !p.success) return { error: "Invalid answers." };
  if (Object.keys(p.data).length < PLACE.length) return { error: "Answer every question." };
  const rec = scorePlacement(p.data as Record<string, number>);
  await savePlacement(s.uid, p.data, rec, rec);
  return { rec };
}

export async function chooseLevelAction(code: unknown) {
  const s = await getSession();
  const c = Code.safeParse(code);
  if (!s || !c.success) return { error: "Choose a level." };
  const cur = await getPlacement(s.uid);
  await savePlacement(s.uid, cur?.answers ?? {}, (cur?.recommended as LevelCode) ?? c.data, c.data);
  revalidatePath("/home");
  return { ok: true };
}

export async function answerAction(lessonId: unknown, questionId: unknown, answer: unknown) {
  const s = await getSession();
  const p = z.object({ lessonId: z.string().uuid(), questionId: z.string().uuid(), answer: z.number().int().min(0).max(10) }).safeParse({ lessonId, questionId, answer });
  if (!s || !p.success) return { error: "Invalid answer." };
  const l = await lessonFor(s.uid, p.data.lessonId, await hasBusinessPlan(s.uid));
  if (!l || l.locked || !l.questions.some((q) => q.id === p.data.questionId)) return { error: "This lesson is locked." };
  return (await answerQuestion(s.uid, p.data.questionId, p.data.answer)) ?? { error: "Question not found." };
}

export async function progressAction(lessonId: unknown, step: unknown, videoPosS?: unknown) {
  const s = await getSession();
  const p = z.object({ lessonId: z.string().uuid(), step: z.number().int().min(0).max(10), videoPosS: z.number().int().min(0).max(36_000).optional() }).safeParse({ lessonId, step, videoPosS });
  if (!s || !p.success) return { error: "Invalid." };
  const l = await lessonFor(s.uid, p.data.lessonId, await hasBusinessPlan(s.uid));
  if (!l || l.locked) return { error: "This lesson is locked." };
  await saveProgress(s.uid, p.data.lessonId, { step: p.data.step, videoPosS: p.data.videoPosS });
  return { ok: true };
}

export async function finishLessonAction(lessonId: unknown, minutesSaved: unknown) {
  const s = await getSession();
  const p = z.object({ lessonId: z.string().uuid(), minutesSaved: z.number().int().min(0).max(120) }).safeParse({ lessonId, minutesSaved });
  if (!s || !p.success) return { error: "Invalid." };
  const l = await lessonFor(s.uid, p.data.lessonId, await hasBusinessPlan(s.uid));
  if (!l || l.locked) return { error: "This lesson is locked." };
  await saveProgress(s.uid, p.data.lessonId, { step: 5, done: true });
  await touchStreak(s.uid, p.data.minutesSaved);
  if (l.lesson.lab === "prompt") await addToolkit(s.uid, "prompts", "My best prompts", { from: l.lesson.title });
  revalidatePath("/home");
  revalidatePath("/roadmap");
  return { ok: true, next: l.next };
}

export async function challengeQuestionsAction(code: unknown) {
  const s = await getSession();
  const c = Code.safeParse(code);
  if (!s || !c.success) return { error: "Invalid." };
  return challengeFor(s.uid, c.data, await hasBusinessPlan(s.uid));
}

export async function submitChallengeAction(code: unknown, answers: unknown) {
  const s = await getSession();
  const p = z.object({ code: Code, answers: z.array(z.object({ id: z.string().uuid(), a: z.number().int().min(0).max(10) })).min(1).max(10) }).safeParse({ code, answers });
  if (!s || !p.success) return { error: "Invalid." };
  const r = await submitChallenge(s.uid, p.data.code, p.data.answers, await hasBusinessPlan(s.uid));
  revalidatePath("/home");
  revalidatePath("/roadmap");
  return r;
}
