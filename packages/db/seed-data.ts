/**
 * Base content seed. Idempotent: only inserts when a table is empty.
 * Lessons get a placeholder video and segment until real licensed videos are added in admin;
 * each question stores a timestamp inside its segment (spec 6.1).
 */
import { count } from "drizzle-orm";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as s from "./schema";
import { LEVELS, LEVEL_ORDER } from "@mafoh/learning/curriculum";
import { AGENTS, AGENT_ORDER, TOOLS } from "@mafoh/agents/catalogue";

type DB = PgliteDatabase<typeof s>;

export const DEFAULT_FLAGS: Record<string, unknown> = {
  "engine.live.wa": false,
  "engine.live.sb": false,
  "live_ask_ai": false,
  "module.career": false,
  ...Object.fromEntries(AGENT_ORDER.map((k) => [`agent.${k}`, true])),
};
export const DEFAULT_SETTINGS: Record<string, unknown> = {
  "challenge.retry_wait_minutes": 10,
  "referral.discount_kobo": 100_000,
  // Model adapter (decision D10). With no provider key both tiers use the built-in practice model.
  "ai.tiers": { strong: { main: "practice:rules-v1", backup: "practice:rules-v1" }, fast: { main: "practice:rules-v1", backup: "practice:rules-v1" } },
  // Kobo per million tokens per "provider:model". Set by admin when a provider is added; paid models without a price are refused.
  "ai.prices": {},
  "ai.user_daily_cap_kobo": 50_000,
  "ai.daily_spend_cap_kobo": 5_000_000,
  "ai.live_runs_per_month": 30,
  "ai.timeout_ms": 30_000,
  // Level pass rules and mission leniency (phase 2, part 3). Editable per level in admin.
  "level.L1.rules": { minStars: 1, challengePass: 3, hintAfter: 2, showMeAfter: 3 },
  "level.L2.rules": { minStars: 1, challengePass: 3, hintAfter: 2, showMeAfter: 3 },
  "level.BL3.rules": { minStars: 2, challengePass: 4, hintAfter: 2, showMeAfter: 3 },
  "level.L4.rules": { minStars: 2, challengePass: 4, hintAfter: 2, showMeAfter: 3 },
  // Harness limits per run (scope correction item 2).
  "run.max_steps": 24,
  "run.max_retries": 2,
  "run.max_cost_kobo": 2_000,
  "run.max_ms": 90_000,
};

export async function seedBase(db: DB) {
  const [{ n }] = await db.select({ n: count() }).from(s.levels);
  if (n === 0) {
    for (const [order, code] of LEVEL_ORDER.entries()) {
      const L = LEVELS[code];
      const status = L.draft ? "draft" : "published";
      const [lvl] = await db.insert(s.levels).values({ code, n: L.n, name: L.name, cert: L.cert, order, mode: L.business ? "business" : "both", status }).returning();
      for (const [i, l] of L.lessons.entries()) {
        const [lesson] = await db.insert(s.lessons).values({
          levelId: lvl.id, order: i, title: l.t, mins: l.mins, module: l.mod ?? null, lab: l.lab,
          labConfig: { pv: l.pv, sim: l.sim }, status, habit: l.habit, outcome: l.outcome, videoBrief: l.brief, missionId: l.mission,
        }).returning();
        const [video] = await db.insert(s.videos).values({ source: "placeholder", licence: {} }).returning();
        const endS = l.mins * 60;
        const [seg] = await db.insert(s.videoSegments).values({ lessonId: lesson.id, videoId: video.id, startS: 0, endS }).returning();
        await db.insert(s.questions).values({
          lessonId: lesson.id, segmentId: seg.id, tsS: Math.round(endS * 0.6), text: l.q[0], options: l.q[1], answer: l.q[2],
          explanation: `The answer is: ${l.q[1][l.q[2]]}`, status,
        });
      }
    }
  }

  const [{ n: nt }] = await db.select({ n: count() }).from(s.agentTemplates);
  if (nt === 0) {
    for (const k of AGENT_ORDER) {
      const a = AGENTS[k];
      await db.insert(s.agentTemplates).values({ kind: k, title: a.title, defaultName: a.defaultName, goal: a.goal, exampleInstructions: a.example, tools: a.tools, triggers: a.triggers, metrics: a.metrics ?? [], tip: a.tip ?? null });
      await db.insert(s.tasks).values(a.tasks.map((t, i) => ({ agentKind: k, label: t.label, order: i })));
    }
    await db.insert(s.tools).values(Object.entries(TOOLS).map(([id, t]) => ({
      id, label: t.label, description: t.desc, risk: t.risk ?? "normal",
      agents: AGENT_ORDER.filter((k) => AGENTS[k].tools.includes(id)),
    })));
  }

  const [{ n: np }] = await db.select({ n: count() }).from(s.prices);
  if (np === 0) {
    await db.insert(s.prices).values([
      { product: "biz", amountKobo: 4_500_000, listKobo: 5_000_000, parts: 1 },
      { product: "biz_inst", amountKobo: 1_500_000, parts: 3 },
      { product: "L1", amountKobo: 500_000 },
      { product: "L2", amountKobo: 1_000_000 },
      { product: "BL3", amountKobo: 3_500_000 },
      { product: "CL3", amountKobo: 2_000_000 },
    ]);
  }

  // Missions (phase 2): insert any missing ones; admin edits are kept.
  const { MISSIONS } = await import("@mafoh/missions/registry");
  if (MISSIONS.length) await db.insert(s.missions).values(MISSIONS.map((m) => ({ id: m.id, levelCode: m.level, type: m.type, title: m.title, config: m as unknown as Record<string, unknown> }))).onConflictDoNothing();

  // Insert any missing flags and settings (new keys arrive with new code; existing admin values are kept).
  await db.insert(s.featureFlags).values(Object.entries(DEFAULT_FLAGS).map(([key, value]) => ({ key, value }))).onConflictDoNothing();
  await db.insert(s.settings).values(Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ key, value }))).onConflictDoNothing();
}
