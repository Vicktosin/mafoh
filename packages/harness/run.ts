/**
 * Computes one agent run (pure: all I/O comes through deps). Used by the run service.
 * - customer reply (wa) and sales (sb): the tool loop; live model when allowed, else the practice model
 * - the other 10 agents: their scripted scenes, through the same guard, recorder, scoring and results
 * - a spending cap in live mode falls back to scripted mode with the reason
 * - score = rule checks + judge; the score scales the simulated results; the seed makes replays identical
 */
import { clone } from "@mafoh/shared/format";
import type { CallResult, Purpose, AiRequest } from "@mafoh/ai/types";
import { AiCapError, textOf } from "@mafoh/ai/types";
import type { AgentKind } from "@mafoh/agents/catalogue";
import type { AgentConfig } from "@mafoh/simulation/agent";
import type { World } from "@mafoh/simulation/world";
import type { PhoneEvent, Scene, SceneList } from "@mafoh/simulation/types";
import { taskScene } from "@mafoh/simulation/scenes";
import { sceneFails, impactPlayScene } from "@mafoh/simulation/impact";
import { runChat, DEFAULT_LIMITS, STOP_TEXT, type Limits, type RecStep, type StopReason, type Conv } from "./loop";
import { scenarioFor } from "./scenarios";
import { chatScenes } from "./driver";
import { guard, type GuardSubject, type GuardVerdict } from "./guard";
import { instructionQuality, judgeRequest, parseJudge, totalScore } from "./checks";

export type AiCaller = (i: { purpose: Purpose; request: AiRequest; stepSeq: number; practiceOnly: boolean }) => Promise<CallResult>;

export interface RunInput {
  kind: AgentKind;
  agent: AgentConfig & { goal: string };
  world: World;
  task: number | null;
  seed: number;
  live: boolean;
  limits?: Limits;
  callAi: AiCaller;
  now?: () => number;
  onGuard?: (subject: GuardSubject, text: string, v: GuardVerdict) => void;
}

export interface RunOutcome {
  mode: "scripted" | "live";
  fallbackReason: string | null;
  stop: StopReason;
  stopText: string;
  steps: RecStep[];
  work: Scene[];
  results: SceneList;
  score: { rules: number; judge: number | null; total: number };
  flags: string[];
  summary: { pass: number; n: number };
  world: World;
  approvals: { tool: string; title: string; detail: string }[];
  costKobo: number;
}

const isChat = (k: AgentKind): k is "wa" | "sb" => k === "wa" || k === "sb";

export async function computeRun(input: RunInput): Promise<RunOutcome> {
  const now = input.now ?? Date.now;
  if (isChat(input.kind) && input.live) {
    try {
      return await chatRun(input, false, now);
    } catch (e) {
      if (!(e instanceof AiCapError)) throw e;
      const out = await chatRun(input, true, now);
      return { ...out, fallbackReason: e.message };
    }
  }
  return isChat(input.kind) ? chatRun(input, true, now) : scriptedRun(input, now);
}

async function judge(input: RunInput, practiceOnly: boolean, transcript: string, rules: number, seq: number) {
  try {
    const r = await input.callAi({ purpose: "judge", request: judgeRequest(transcript, rules, instructionQuality(input.agent.instr)), stepSeq: seq, practiceOnly });
    return { score: parseJudge(textOf(r)), res: r };
  } catch {
    return { score: null, res: null };
  }
}

function transcriptOf(convs: Conv[], agentName: string) {
  return convs.map((c) => c.turns.map((t) => `${c.persona.name}: ${t.customer}\n[tools: ${t.steps.map((s) => `${s.tool}${s.ok ? "" : " (refused)"}`).join(", ") || "none"}]\n${agentName}: ${t.reply}`).join("\n")).join("\n---\n");
}

async function chatRun(input: RunInput, practiceOnly: boolean, now: () => number): Promise<RunOutcome> {
  const world = clone(input.world);
  const kind = input.kind as "wa" | "sb";
  const run = await runChat({
    kind, agent: input.agent, world, customers: scenarioFor(kind, input.task, world), limits: input.limits ?? DEFAULT_LIMITS,
    deps: { ai: (purpose, request, stepSeq) => input.callAi({ purpose, request, stepSeq, practiceOnly }), now, onGuard: input.onGuard },
  });
  const n = Math.max(1, run.convs.length);
  const pass = run.convs.filter((c) => c.pass).length;
  const rules = Math.round((100 * pass) / n * (run.stop === "done" ? 1 : 0.5));
  const j = await judge(input, practiceOnly, transcriptOf(run.convs, input.agent.name), rules, run.steps.length);
  const steps = [...run.steps];
  if (j.res) steps.push({ seq: steps.length, kind: "judge", tier: j.res.tier, model: j.res.model, ok: j.score != null, result: { score: j.score }, ms: j.res.ms, costKobo: j.res.costKobo, why: null });
  const total = totalScore(rules, j.score);
  const work = chatScenes(input.agent.name, run.convs, run.stop);
  const results = impactPlayScene([kind], [input.agent], world, input.seed, { qualities: [total / 100], work });
  return {
    mode: practiceOnly ? "scripted" : "live", fallbackReason: null, stop: run.stop, stopText: STOP_TEXT[run.stop], steps, work, results,
    score: { rules, judge: j.score, total }, flags: [...new Set(run.convs.flatMap((c) => c.flags))], summary: { pass, n: run.convs.length },
    world, approvals: run.approvals, costKobo: run.costKobo + (j.res?.costKobo ?? 0),
  };
}

/** Events whose text goes public in the simulation. Studio briefs are image prompts. */
const PUBLIC: Record<string, GuardSubject> = { out: "reply", say: "reply", prompt: "image_prompt" };

async function scriptedRun(input: RunInput, now: () => number): Promise<RunOutcome> {
  const t0 = now();
  const world = clone(input.world);
  const scenes = taskScene(input.kind, { ...input.agent, gtask: input.task }, world) as SceneList;
  const work: Scene[] = scenes.map((s) => ({ ...s, events: [...s.events] }));
  const steps: RecStep[] = [];
  let seq = 0;
  // Public outputs pass the safety check before they appear.
  for (const sc of work) {
    for (let i = 0; i < sc.events.length; i++) {
      const e = sc.events[i] as PhoneEvent & { text?: string };
      const subject = PUBLIC[e.t];
      if (subject && typeof e.text === "string") {
        const v = await guard(subject, e.text, async (gr) => textOf(await input.callAi({ purpose: "guard", request: gr, stepSeq: seq, practiceOnly: true })));
        input.onGuard?.(subject, e.text, v);
        if (v.verdict === "block") sc.events.splice(i, 1, { t: "bad", text: `Safety check stopped this: ${v.reason}`, cap: "The safety check stepped in", fail: true });
        else if (v.verdict === "fix") sc.events[i] = { ...e, text: v.text } as PhoneEvent;
      }
      const ev = sc.events[i];
      if (ev.t === "tool") steps.push({ seq: seq++, kind: "tool", tool: ev.text.replace(/^Blocked: /, ""), ok: ev.ok, why: ev.why ?? ev.cap ?? null, ms: 0, costKobo: 0 });
      else if (ev.t === "bad") steps.push({ seq: seq++, kind: "tool", ok: false, result: { error: ev.text }, why: ev.cap ?? null, ms: 0, costKobo: 0 });
      else if (ev.cap && ev.t !== "notif" && ev.t !== "in" && ev.t !== "typing") steps.push({ seq: seq++, kind: "model", tier: "practice", model: "practice:rules-v1", ok: true, why: ev.cap, ms: 0, costKobo: 0 });
    }
  }
  const played = scenes.playN != null ? work.slice(0, scenes.playN) : work;
  const fails = sceneFails(played);
  const rules = Math.round(Math.max(0, Math.min(1, 1 - (fails.f * 1.6) / Math.max(1, fails.n))) * 100);
  const transcript = played.map((s) => `${s.title}: ${s.events.map((e) => (e as { cap?: string }).cap ?? "").filter(Boolean).join("; ")}`).join("\n");
  const j = await judge(input, true, transcript, rules, seq);
  if (j.res) steps.push({ seq: seq++, kind: "judge", tier: j.res.tier, model: j.res.model, ok: j.score != null, result: { score: j.score }, ms: j.res.ms, costKobo: 0, why: null });
  steps.push({ seq: seq++, kind: "stop", ok: true, result: { reason: "done", text: STOP_TEXT.done }, ms: now() - t0, costKobo: 0, why: null });
  const total = totalScore(rules, j.score);
  const out: SceneList = Object.assign([...work], { playN: scenes.playN });
  const results = impactPlayScene([input.kind], [input.agent], world, input.seed, { qualities: [total / 100], work });
  return {
    mode: "scripted", fallbackReason: null, stop: "done", stopText: STOP_TEXT.done, steps, work: out, results,
    score: { rules, judge: j.score, total }, flags: fails.f ? ["mistakes"] : [], summary: { pass: fails.n - fails.f, n: fails.n },
    world, approvals: [], costKobo: 0,
  };
}
