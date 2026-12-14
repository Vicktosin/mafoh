"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getSession } from "@mafoh/identity/session";
import { levelAccess } from "@mafoh/billing/server";
import { PLACE, scorePlacement, LEVELS, type LevelCode } from "@mafoh/learning/content";
import { answerQuestion, lessonFor, saveProgress, savePlacement, getPlacement, challengeFor, submitChallenge } from "@mafoh/learning/server";
import { touchStreak, addToolkit } from "@mafoh/engagement/server";
import { awardXp } from "@mafoh/engagement/rewards";
import { allBests, progressOf, recordLessonMission, levelRules } from "@mafoh/missions/server";
import { runStats } from "@mafoh/harness/service";
import { levelGate } from "@mafoh/learning/server";
import { careerContext, resolveCsim } from "@mafoh/career/server";
import { careerScenes, careerScore } from "@mafoh/career/scenes";
import type { CareerConfig } from "@mafoh/career/agents";

const Code = z.enum(["L1", "L2", "BL3", "CL3"]);
const Flags = z.record(z.string().max(40), z.boolean()).refine((r) => Object.keys(r).length <= 30);
const CareerCfg = z.object({ tools: Flags, approve: z.boolean(), guide: Flags });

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
  const l = await lessonFor(s.uid, p.data.lessonId, await levelAccess(s.uid));
  if (!l || l.locked || !l.questions.some((q) => q.id === p.data.questionId)) return { error: "This lesson is locked." };
  return (await answerQuestion(s.uid, p.data.questionId, p.data.answer)) ?? { error: "Question not found." };
}

export async function progressAction(lessonId: unknown, step: unknown, videoPosS?: unknown) {
  const s = await getSession();
  const p = z.object({ lessonId: z.string().uuid(), step: z.number().int().min(0).max(10), videoPosS: z.number().int().min(0).max(36_000).optional() }).safeParse({ lessonId, step, videoPosS });
  if (!s || !p.success) return { error: "Invalid." };
  const l = await lessonFor(s.uid, p.data.lessonId, await levelAccess(s.uid));
  if (!l || l.locked) return { error: "This lesson is locked." };
  await saveProgress(s.uid, p.data.lessonId, { step: p.data.step, videoPosS: p.data.videoPosS });
  return { ok: true };
}

export async function finishLessonAction(lessonId: unknown, minutesSaved: unknown, careerCfg?: unknown) {
  const s = await getSession();
  const p = z.object({ lessonId: z.string().uuid(), minutesSaved: z.number().int().min(0).max(120) }).safeParse({ lessonId, minutesSaved });
  if (!s || !p.success) return { error: "Invalid." };
  const l = await lessonFor(s.uid, p.data.lessonId, await levelAccess(s.uid));
  if (!l || l.locked) return { error: "This lesson is locked." };
  const missionId = l.lesson.missionId;
  // Level 1 and 2: the mission must be passed first (scored on the server in submitMissionAction).
  if (l.lesson.lab === "mission" && missionId) {
    const rules = await levelRules(l.level.code);
    const [pr] = await progressOf(s.uid, [missionId]);
    if ((pr?.best ?? 0) < rules.minStars) return { error: "Finish the mission first." };
  }
  // Career simulator labs: rerun the learner's agent set-up here, so the score can't be faked from the browser.
  const lessonDef = LEVELS[l.level.code as LevelCode]?.lessons[l.lesson.order];
  let careerStars: number | null = null;
  if (l.lesson.lab === "csim") {
    const cfg = CareerCfg.safeParse(careerCfg);
    if (!cfg.success) return { error: "Run your agent first." };
    const c = await careerContext(s.uid);
    const agent = resolveCsim(lessonDef?.csim, c.answers);
    if (!agent) return { error: "Invalid." };
    const { score } = careerScore(careerScenes(agent, c.world, cfg.data as CareerConfig));
    if (score < 80) return { error: "Your agent needs 80 or more to pass. Change it and run it again." };
    careerStars = score >= 95 ? 3 : 2;
  }
  const first = !l.progress.done;
  await saveProgress(s.uid, p.data.lessonId, { step: 5, done: true });
  await touchStreak(s.uid, p.data.minutesSaved);
  if (l.lesson.lab === "prompt") await addToolkit(s.uid, "prompts", "My best prompts", { from: l.lesson.title });
  // Level 3 and 4 lessons record their mission stars here: simulator labs from the run score, other labs 3 stars.
  if (missionId && l.lesson.lab !== "mission") {
    const sim = lessonDef?.sim;
    const score = sim ? (await runStats(s.uid)).find((r) => r.kind === sim)?.score ?? null : null;
    const stars = careerStars ?? (!sim ? 3 : score == null ? 1 : score >= 85 ? 3 : score >= 60 ? 2 : 1);
    await recordLessonMission(s.uid, missionId, stars);
  }
  let levelDone: { code: string; verifyCode: string } | null = null;
  const extra: string[] = first ? ["first_lesson"] : [];
  if (first && l.level.code !== "L4") {
    const gate = await levelGate(s.uid, l.level.code as LevelCode);
    if (gate.passed && gate.verifyCode) { levelDone = { code: l.level.code, verifyCode: gate.verifyCode }; extra.push(`level_${l.level.code}`); }
  }
  const xp = first ? await awardXp(s.uid, 25, `lesson:${l.lesson.id}:once`, extra, await allBests(s.uid)) : null;
  revalidatePath("/home");
  revalidatePath("/roadmap");
  return { ok: true as const, next: l.next, xp, levelDone };
}

export async function challengeQuestionsAction(code: unknown) {
  const s = await getSession();
  const c = Code.safeParse(code);
  if (!s || !c.success) return { error: "Invalid." };
  return challengeFor(s.uid, c.data, await levelAccess(s.uid));
}

export async function submitChallengeAction(code: unknown, answers: unknown) {
  const s = await getSession();
  const p = z.object({ code: Code, answers: z.array(z.object({ id: z.string().uuid(), a: z.number().int().min(0).max(10) })).min(1).max(10) }).safeParse({ code, answers });
  if (!s || !p.success) return { error: "Invalid." };
  const r = await submitChallenge(s.uid, p.data.code, p.data.answers, await levelAccess(s.uid));
  revalidatePath("/home");
  revalidatePath("/roadmap");
  return r;
}
