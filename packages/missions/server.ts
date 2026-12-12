/**
 * Missions module (server). Owns missions, mission_attempts and mission_progress.
 * Scoring is always done here, so stars cannot be set from the browser.
 */
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { getSetting } from "@mafoh/admin/settings";
import { MISSIONS, missionById } from "./registry";
import type { MissionDef, MissionResult } from "./types";
import { DEFAULT_RULES, finalStars, headline, helpFor, type LevelRules } from "./stars";
import { evaluate } from "./evaluate";
import { bizVars, fillDeep, checkerLines } from "./fill";

export async function seedMissions() {
  const db = await getDb();
  if (!MISSIONS.length) return;
  await db.insert(schema.missions).values(MISSIONS.map((m) => ({ id: m.id, levelCode: m.level, type: m.type, title: m.title, config: m as unknown as Record<string, unknown> }))).onConflictDoNothing();
}

/** The mission as admins last edited it (database), over the code default. */
export async function getMission(id: string): Promise<MissionDef | null> {
  const base = missionById(id);
  const db = await getDb();
  const [row] = await db.select().from(schema.missions).where(eq(schema.missions.id, id));
  if (!row && !base) return null;
  if (row && row.status !== "published") return null;
  return { ...(base ?? {}), ...((row?.config ?? {}) as Partial<MissionDef>) } as MissionDef;
}

export async function levelRules(code: string): Promise<LevelRules> {
  const s = await getSetting<Partial<LevelRules> | undefined>(`level.${code}.rules`).catch(() => undefined);
  return { ...(DEFAULT_RULES[code] ?? DEFAULT_RULES.BL3), ...(s ?? {}) };
}

export async function progressOf(userId: string, missionIds: string[]) {
  if (!missionIds.length) return [];
  const db = await getDb();
  return db.select().from(schema.missionProgress).where(and(eq(schema.missionProgress.userId, userId), inArray(schema.missionProgress.missionId, missionIds)));
}

export async function allBests(userId: string) {
  const db = await getDb();
  return (await db.select({ best: schema.missionProgress.best }).from(schema.missionProgress).where(eq(schema.missionProgress.userId, userId))).map((x) => x.best);
}

export async function markShownHow(userId: string, missionId: string) {
  const db = await getDb();
  await db.insert(schema.missionProgress).values({ userId, missionId, shownHow: true }).onConflictDoUpdate({ target: [schema.missionProgress.userId, schema.missionProgress.missionId], set: { shownHow: true } });
}

async function record(userId: string, missionId: string, stars: number, details: object) {
  const db = await getDb();
  await db.insert(schema.missionAttempts).values({ userId, missionId, stars, details });
  const [cur] = await db.select().from(schema.missionProgress).where(and(eq(schema.missionProgress.userId, userId), eq(schema.missionProgress.missionId, missionId)));
  const tries = (cur?.tries ?? 0) + 1, best = Math.max(cur?.best ?? 0, stars);
  await db.insert(schema.missionProgress).values({ userId, missionId, tries, best, shownHow: cur?.shownHow ?? false })
    .onConflictDoUpdate({ target: [schema.missionProgress.userId, schema.missionProgress.missionId], set: { tries, best } });
  return { tries, best, prevBest: cur?.best ?? 0, shownHow: cur?.shownHow ?? false };
}

/** Score one try, record it, and say what help to offer next. */
export async function submitMission(userId: string, missionId: string, answers: unknown, world: { bizName: string; items: { n: string; p: number }[]; fee: number; hours: string; delivery: string }) {
  const def = await getMission(missionId);
  if (!def) throw new Error("Unknown mission");
  const rules = await levelRules(def.level);
  const vars = bizVars(world);
  const e = evaluate(def, answers, { vars, products: world.items.map((i) => i.n), world });
  const db = await getDb();
  const [cur] = await db.select().from(schema.missionProgress).where(and(eq(schema.missionProgress.userId, userId), eq(schema.missionProgress.missionId, missionId)));
  const s = finalStars({ got: e.got, th: def.success.th, rules, privateData: e.privateData, shownHow: !!cur?.shownHow });
  const r = await record(userId, missionId, s.stars, { got: e.got, total: e.total, answers, warning: s.warning });
  const help = helpFor(r.tries, rules, r.best >= rules.minStars);
  const result: MissionResult = {
    stars: s.stars, passed: s.passed, headline: headline(s.stars, s.passed), wentWell: e.wentWell,
    improve: s.stars >= 3 ? null : e.improve, warning: s.warning, got: e.got, total: e.total, tries: r.tries, best: r.best,
    hint: help.hint ? fillDeep(def.hint, vars) : null, showMe: help.showMe && !r.shownHow,
    firstPass: s.passed && r.prevBest < rules.minStars, stats: e.stats, phone: e.phone,
  };
  return { result, def, toolkitBody: e.toolkitBody, rules };
}

/** Level 3 and 4 lessons without a scored simulator record their stars here when the lesson is finished. */
export async function recordLessonMission(userId: string, missionId: string, stars: number) {
  await record(userId, missionId, stars, { lesson: true });
}

export { MISSIONS };

/** What the browser needs to play a mission: the definition filled with the learner's own business, plus progress. */
export interface MissionView {
  id: string; level: string; type: MissionDef["type"]; title: string; goal: string; steps: string[]; note: string; successText: string;
  responses: Record<string, unknown>; hint: string; showMe: MissionDef["showMe"];
  checker: ReturnType<typeof checkerLines> | null; items: { n: string; p: number }[]; bizName: string;
  progress: { tries: number; best: number; shownHow: boolean }; rules: LevelRules; liveAskAi: boolean;
  lesson: number; world: { bizName: string; items: { n: string; p: number }[]; fee: number; hours: string; delivery: string };
}
export async function missionView(userId: string, missionId: string, world: { bizName: string; items: { n: string; p: number }[]; fee: number; hours: string; delivery: string }, liveAskAi = false): Promise<MissionView | null> {
  const def = await getMission(missionId);
  if (!def) return null;
  const vars = bizVars(world);
  const [p] = await progressOf(userId, [missionId]);
  return {
    id: def.id, level: def.level, type: def.type, title: def.title, goal: fillDeep(def.goal, vars), steps: fillDeep(def.steps, vars),
    note: fillDeep(def.snapshot?.note ?? "", vars), successText: def.success.text,
    responses: fillDeep(def.responses ?? {}, vars), hint: fillDeep(def.hint, vars), showMe: fillDeep(def.showMe, vars),
    checker: def.type === "checker" ? checkerLines(world) : null, items: world.items.map((i) => ({ n: i.n, p: i.p })), bizName: world.bizName,
    progress: { tries: p?.tries ?? 0, best: p?.best ?? 0, shownHow: p?.shownHow ?? false }, rules: await levelRules(def.level), liveAskAi,
    lesson: def.lesson, world: { bizName: world.bizName, items: world.items.map((i) => ({ n: i.n, p: i.p })), fee: world.fee, hours: world.hours, delivery: world.delivery },
  };
}
