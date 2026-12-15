/**
 * Base content seed. Idempotent: only inserts when a table is empty.
 * Lessons get a placeholder video and segment until a video is added from the checked list (packages/learning/videos.ts) or in admin;
 * each question stores a timestamp inside its segment (spec 6.1).
 */
import { and, count, eq } from "drizzle-orm";
import { VIDEO_PICKS, toSeconds } from "@mafoh/learning/videos";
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
  // Invite discount for buyers paying in US dollars, in cents.
  "referral.discount_usd_cents": 100,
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
  "level.CL3.rules": { minStars: 2, challengePass: 4, hintAfter: 2, showMeAfter: 3 },
  "level.L4.rules": { minStars: 2, challengePass: 4, hintAfter: 2, showMeAfter: 3 },
  // Harness limits per run (scope correction item 2).
  "run.max_steps": 24,
  "run.max_retries": 2,
  "run.max_cost_kobo": 2_000,
  "run.max_ms": 90_000,
};

async function insertLevel(db: DB, order: number, code: (typeof LEVEL_ORDER)[number]) {
  const L = LEVELS[code];
  const status = L.draft ? "draft" : "published";
  const [lvl] = await db.insert(s.levels).values({ code, n: L.n, name: L.name, cert: L.cert, order, mode: L.business ? "business" : L.career ? "career" : "both", status }).returning();
  for (const [i, l] of L.lessons.entries()) {
    const [lesson] = await db.insert(s.lessons).values({
      levelId: lvl.id, order: i, title: l.t, mins: l.mins, module: l.mod ?? null, lab: l.lab,
      labConfig: { pv: l.pv, sim: l.sim, csim: l.csim }, status, habit: l.habit, outcome: l.outcome, videoBrief: l.brief, missionId: l.mission,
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

export async function seedBase(db: DB) {
  // Levels: insert any level missing from the database (new levels arrive with new code; admin edits are kept).
  const have = new Set((await db.select({ code: s.levels.code }).from(s.levels)).map((l) => l.code));
  for (const [order, code] of LEVEL_ORDER.entries()) if (!have.has(code)) await insertLevel(db, order, code);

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
  } else {
    // Agents added after the first seed (the Ads agent, December 2026) arrive with new code; admin edits are kept.
    const haveKinds = new Set((await db.select({ kind: s.agentTemplates.kind }).from(s.agentTemplates)).map((t) => t.kind));
    for (const k of AGENT_ORDER) {
      if (haveKinds.has(k)) continue;
      const a = AGENTS[k];
      await db.insert(s.agentTemplates).values({ kind: k, title: a.title, defaultName: a.defaultName, goal: a.goal, exampleInstructions: a.example, tools: a.tools, triggers: a.triggers, metrics: a.metrics ?? [], tip: a.tip ?? null });
      await db.insert(s.tasks).values(a.tasks.map((t, i) => ({ agentKind: k, label: t.label, order: i })));
    }
    const haveTools = new Set((await db.select({ id: s.tools.id }).from(s.tools)).map((t) => t.id));
    const newTools = Object.entries(TOOLS).filter(([id]) => !haveTools.has(id));
    if (newTools.length) await db.insert(s.tools).values(newTools.map(([id, t]) => ({
      id, label: t.label, description: t.desc, risk: t.risk ?? "normal",
      agents: AGENT_ORDER.filter((k) => AGENTS[k].tools.includes(id)),
    })));
    // The marketing agent became the social media agent when paid ads got their own agent. Only untouched defaults change.
    await db.update(s.agentTemplates).set({ title: AGENTS.cs.title, goal: AGENTS.cs.goal, exampleInstructions: AGENTS.cs.example })
      .where(and(eq(s.agentTemplates.kind, "cs"), eq(s.agentTemplates.title, "Marketing agent")));
  }

  // Prices: insert any product missing (admin changes to existing prices are kept).
  {
    await db.insert(s.prices).values([
      { product: "biz", amountKobo: 4_500_000, listKobo: 5_000_000, parts: 1 },
      { product: "biz_inst", amountKobo: 1_500_000, parts: 3 },
      { product: "L1", amountKobo: 500_000 },
      { product: "L2", amountKobo: 1_000_000 },
      { product: "BL3", amountKobo: 3_500_000 },
      { product: "CL3", amountKobo: 2_000_000 },
      // Career bundle: Levels 1, 2 and career Level 3.
      { product: "career", amountKobo: 3_000_000, listKobo: 3_500_000, parts: 1 },
      { product: "career_inst", amountKobo: 1_000_000, parts: 3 },
    ]).onConflictDoNothing();
  }

  await applyVideoPicks(db);

  // Missions (phase 2): insert any missing ones; admin edits are kept.
  const { MISSIONS } = await import("@mafoh/missions/registry");
  if (MISSIONS.length) await db.insert(s.missions).values(MISSIONS.map((m) => ({ id: m.id, levelCode: m.level, type: m.type, title: m.title, config: m as unknown as Record<string, unknown> }))).onConflictDoNothing();

  // Insert any missing flags and settings (new keys arrive with new code; existing admin values are kept).
  await db.insert(s.featureFlags).values(Object.entries(DEFAULT_FLAGS).map(([key, value]) => ({ key, value }))).onConflictDoNothing();
  await db.insert(s.settings).values(Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ key, value }))).onConflictDoNothing();
}

/**
 * Fill lessons from the checked video list (packages/learning/videos.ts). Runs on every start but only touches a
 * lesson whose videos are all still placeholders, so admin changes are never overwritten. Questions keep their
 * segment; a timestamp that falls outside the new main segment is moved inside it.
 */
export async function applyVideoPicks(db: DB) {
  const levels = await db.select({ id: s.levels.id, code: s.levels.code }).from(s.levels);
  const lessons = await db.select({ id: s.lessons.id, levelId: s.lessons.levelId, order: s.lessons.order }).from(s.lessons);
  const segs = await db.select().from(s.videoSegments);
  const placeholder = new Set((await db.select({ id: s.videos.id, source: s.videos.source }).from(s.videos)).filter((v) => v.source === "placeholder").map((v) => v.id));
  const byLesson = new Map<string, typeof VIDEO_PICKS>();
  for (const p of VIDEO_PICKS) {
    const lvl = levels.find((l) => l.code === p.level);
    const lesson = lvl && lessons.find((l) => l.levelId === lvl.id && l.order === p.order);
    if (!lesson) continue;
    byLesson.set(lesson.id, [...(byLesson.get(lesson.id) ?? []), p]);
  }
  for (const [lessonId, picks] of byLesson) {
    const mine = segs.filter((x) => x.lessonId === lessonId);
    if (mine.some((x) => !placeholder.has(x.videoId))) continue;
    await db.transaction(async (tx) => {
      let main = mine.find((x) => x.role === "main") ?? null;
      for (const p of picks) {
        const [video] = await tx.insert(s.videos).values({ source: "youtube", url: `https://youtu.be/${p.id}`, title: p.title, channel: p.channel, licence: {} }).returning();
        const seg = { videoId: video.id, startS: toSeconds(p.start), endS: toSeconds(p.end), role: p.role, note: p.note ?? null };
        if (p.role === "main" && main) main = (await tx.update(s.videoSegments).set(seg).where(eq(s.videoSegments.id, main.id)).returning())[0];
        else {
          const [row] = await tx.insert(s.videoSegments).values({ lessonId, ...seg }).returning();
          if (p.role === "main") main = row;
        }
      }
      if (!main) return;
      const qs = await tx.select({ id: s.questions.id, tsS: s.questions.tsS }).from(s.questions).where(eq(s.questions.lessonId, lessonId));
      for (const q of qs) {
        if (q.tsS >= main.startS && q.tsS <= main.endS) continue;
        await tx.update(s.questions).set({ segmentId: main.id, tsS: main.startS + Math.round((main.endS - main.startS) * 0.6) }).where(eq(s.questions.id, q.id));
      }
    });
  }
}
