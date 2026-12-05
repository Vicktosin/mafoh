/**
 * Run service (server only). Owns runs, run_steps, run_events, approvals, guard_checks and phone_queue writes.
 * Reads and saves the business only through the simulation module's store functions.
 *
 *  1. load the saved business (version v)
 *  2. compute the run (live model when its flag is on and a provider is configured; otherwise scripted)
 *  3. in one transaction: lock the business, check v, save the new state, take the next phone slot (one phone
 *     queue per business), record the run, its steps, scenes, approvals and safety checks
 *  4. if the business changed meanwhile, recompute (at most 3 times)
 */
import { getDb, schema, type DB } from "@mafoh/db/client";
import { ai, liveCapable } from "@mafoh/ai";
import { getFlag, getSetting } from "@mafoh/admin/settings";
import type { AgentKind } from "@mafoh/agents/catalogue";
import type { AgentConfig } from "@mafoh/simulation/agent";
import { phoneDurationMs } from "@mafoh/simulation/pace";
import { commitRunToTwin, getOrCreateTwin } from "@mafoh/simulation/store";
import type { CheckupAnswers } from "@mafoh/funnel/content";
import { computeRun, type RunOutcome } from "./run";
import type { GuardSubject, GuardVerdict } from "./guard";
import type { Limits } from "./loop";

export interface StartRun {
  userId: string;
  kind: AgentKind;
  agentVersionId: string;
  agent: AgentConfig & { goal: string };
  task: number | null;
  business: () => Promise<{ bizName: string; answers: CheckupAnswers }>;
}

export async function startRun(s: StartRun) {
  const db = await getDb();
  const live = (s.kind === "wa" || s.kind === "sb") && liveCapable() && (await getFlag(`engine.live.${s.kind}`));
  const limits: Limits = {
    maxSteps: await getSetting<number>("run.max_steps"), maxRetries: await getSetting<number>("run.max_retries"),
    maxCostKobo: await getSetting<number>("run.max_cost_kobo"), maxMs: await getSetting<number>("run.max_ms"),
  };
  for (let attempt = 0; attempt < 3; attempt++) {
    const twin = await getOrCreateTwin(s.userId, s.business);
    const runId = crypto.randomUUID();
    const seed = Math.floor(Math.random() * 1_000_000);
    const guards: { subject: GuardSubject; text: string; v: GuardVerdict }[] = [];
    const out: RunOutcome = await computeRun({
      kind: s.kind, agent: s.agent, world: twin.state, task: s.task, seed, live, limits,
      callAi: (i) => ai.call({ ...i, userId: s.userId, runId, agentKind: s.kind }),
      onGuard: (subject, text, v) => guards.push({ subject, text, v }),
    });
    const durationMs = phoneDurationMs(out.work as never);
    const saved = await db.transaction(async (tx) => {
      const t = tx as unknown as DB;
      const slot = await commitRunToTwin(t, { twinId: twin.id, version: twin.version, state: out.world, runId, durationMs, now: Date.now(), action: { kind: "run", agentKind: s.kind, agentName: s.agent.name, scenes: out.work.length } });
      if (!slot) return null;
      await t.insert(schema.runs).values({
        id: runId, userId: s.userId, agentVersionId: s.agentVersionId, agentKind: s.kind, taskIndex: s.task, twinId: twin.id,
        mode: out.mode, status: out.stop === "done" ? "done" : "stopped", stopReason: out.stopText, fallbackReason: out.fallbackReason,
        score: out.score.total, scoreParts: out.score, flags: out.flags, impact: out.results, seed, costKobo: out.costKobo, endedAt: new Date(),
      });
      if (out.steps.length) await t.insert(schema.runSteps).values(out.steps.map((st) => ({ runId, seq: st.seq, kind: st.kind, tier: st.tier ?? null, model: st.model ?? null, tool: st.tool ?? null, input: (st.input ?? null) as object, result: (st.result ?? null) as object, ok: st.ok, why: st.why ?? null, ms: st.ms, costKobo: st.costKobo })));
      if (out.work.length) await t.insert(schema.runEvents).values(out.work.map((sc, i) => ({ runId, seq: i, sceneIdx: i, type: "scene", payload: sc as object })));
      if (out.approvals.length) await t.insert(schema.approvals).values(out.approvals.map((a) => ({ userId: s.userId, runId, agentKind: s.kind, tool: a.tool, title: a.title, detail: a.detail })));
      if (guards.length) await t.insert(schema.guardChecks).values(guards.map((g) => ({ userId: s.userId, runId, subject: g.subject, text: g.text.slice(0, 2000), verdict: g.v.verdict, reason: g.v.reason, by: g.v.by })));
      return slot;
    });
    if (saved) return { runId, outcome: out, slot: saved, durationMs };
  }
  throw new Error("Your business was busy. Please try again.");
}

export async function recordGuard(userId: string | null, subject: GuardSubject, text: string, v: GuardVerdict) {
  const db = await getDb();
  await db.insert(schema.guardChecks).values({ userId, subject, text: text.slice(0, 2000), verdict: v.verdict, reason: v.reason, by: v.by });
}
