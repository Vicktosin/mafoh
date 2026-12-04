/**
 * Pre-payment preview scenes and run summaries (prototype: pvPlayer, previewNums, agFinish,
 * prepareRun, csQuality).
 */
import { AGENTS, JOB_KIND, type AgentKind, type JobId } from "@mafoh/agents/catalogue";
import { clone, rnd } from "@mafoh/shared/format";
import type { AgentConfig } from "./agent";
import { genWeek } from "./generic";
import { impactPlayScene, sceneFails } from "./impact";
import { makePosts } from "./posts";
import { personas, respond, type ToolLog } from "./respond";
import { idealAgent, sceneFor } from "./scenes";
import type { Scene, SceneList } from "./types";
import type { World } from "./world";

export type PreviewTab = "day" | JobId;

const named = (k: AgentKind, name: string, w: World) => ({ ...idealAgent(k, name, w), name });

/** Scenes for a preview tab. "day" plays the first scene of each job (and marketing's second). */
export function previewScenes(tab: PreviewTab, name: string, jobs: JobId[], w: World): SceneList {
  if (tab === "day") {
    const out: Scene[] = [], rest: Scene[] = [];
    jobs.forEach((j) => {
      const sc = sceneFor(JOB_KIND[j], named(JOB_KIND[j], name, w), w);
      sc.forEach((sg, i) => (i === 0 || (j === "marketing" && i === 1) ? out : rest).push(sg));
    });
    const all: SceneList = [...out, ...rest];
    all.playN = out.length;
    return all;
  }
  return sceneFor(JOB_KIND[tab], named(JOB_KIND[tab], name, w), w);
}

/** The results that follow a preview tab, inside the phone. */
export function previewImpact(tab: PreviewTab, name: string, jobs: JobId[], w: World, seed = 0): SceneList {
  const kinds = tab === "day" ? jobs.map((j) => JOB_KIND[j]) : [JOB_KIND[tab]];
  return impactPlayScene(kinds, kinds.map((k) => named(k, name, w)), w, seed);
}

export function previewNums(w: World) {
  const v = w.volume, avg = w.items.reduce((s, i) => s + i.p, 0) / Math.max(1, w.items.length);
  const msgsWk = v * 6, ordersBefore = Math.round(msgsWk * 0.1), ordersAfter = Math.round(msgsWk * 0.15), lost = Math.round(msgsWk * 0.25);
  return {
    v, msgsWk, ordersBefore, ordersAfter, revBefore: ordersBefore * avg, revAfter: ordersAfter * avg,
    lo: Math.max(1, Math.round((v * 0.4 * 2 * 6) / 60)), hi: Math.max(2, Math.round((v * 0.6 * 3 * 6) / 60)), lost,
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((_, i) => [Math.round((ordersBefore / 7) * (0.7 + rnd(i + 11) * 0.6)), Math.round((ordersAfter / 7) * (0.8 + rnd(i + 21) * 0.6))]),
  };
}

export function csQuality(a: AgentConfig): number {
  let q = 0.6;
  const instrLen = String(a.instr).split("\n").filter((l) => l.trim() && !/^(WHO YOU ARE|HOW TO TALK|WHAT TO DO|NEVER DO)$/.test(l.trim())).join(" ").trim().length;
  if (a.tools.brand_voice && instrLen > 120) q += 0.25;
  if (a.tools.read_insights) q += 0.15;
  if (a.tools.reply_comments) q += 0.1;
  if (/call to action|send us a message|dm|order/.test(a.instr.toLowerCase())) q += 0.1;
  return q;
}

export interface Conversation { name: string; conv: { from: "c" | "a"; text: string }[]; log: ToolLog[]; flags: string[]; pass: boolean }
export interface RunSummary { lo: number; hi: number; pass: number; n: number; kept: number; score: number; flags: string[]; convs: Conversation[] }

/**
 * Summary of a scripted run, used for results and the "hours a week possible" line.
 * Chat agents (wa, sb) are scored by persona pass rate, generic agents by jobs done,
 * the rest by the share of steps without mistakes.
 */
export function runSummary(k: AgentKind, a: AgentConfig, w: World): RunSummary {
  let pass = 1, n = 1, kept = 0;
  let convs: Conversation[] = [];
  const flags = new Set<string>();
  if (k === "wa" || k === "sb") {
    const T = clone(w);
    convs = personas(T).map((p) => {
      const log: ToolLog[] = [], conv: Conversation["conv"] = [], f: string[] = [];
      p.msgs.forEach((m) => { conv.push({ from: "c", text: m }); const r = respond(a, T, m, log); f.push(...r.flags); conv.push({ from: "a", text: r.text }); });
      f.forEach((x) => flags.add(x));
      return { name: p.name, conv, log, flags: f, pass: p.pass(f) };
    });
    n = convs.length || 1;
    pass = convs.filter((c) => c.pass).length;
  } else if (AGENTS[k].events) {
    const ev = genWeek(k, a, w);
    n = ev.length || 1;
    pass = ev.filter((e) => e.ok).length;
  } else {
    if (k === "cs") kept = a.tools.create_post && a.tools.schedule_post ? makePosts(w, a.name, csQuality(a), a.tools.read_insights ? 9 : 6).length : 0;
    const f = sceneFails(sceneFor(k, a, w));
    n = f.n || 1;
    pass = f.n - f.f;
  }
  const r = pass / n, v = w.volume;
  return {
    lo: Math.max(0, Math.round((v * 0.4 * r * 2 * 6) / 60)),
    hi: Math.max(1, Math.round((v * 0.6 * r * 3 * 6) / 60)),
    pass, n, kept, score: Math.round(r * 100), flags: [...flags], convs,
  };
}
