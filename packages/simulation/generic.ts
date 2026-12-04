/** Helpers for the generic "task agents" (prototype: genFill, twinMoney, genWeek, genResult). */
import { AGENTS, type AgentKind } from "@mafoh/agents/catalogue";
import { BUSINESS_SAMPLES } from "@mafoh/funnel/content";
import { naira } from "@mafoh/shared/format";
import type { AgentConfig } from "./agent";
import type { World } from "./world";

export function worldMoney(w: World) {
  const avg = w.items.reduce((s, i) => s + i.p, 0) / Math.max(1, w.items.length);
  return { avg, owed: Math.round((avg * 1.5) / 500) * 500 };
}

export const product = (w: World) => BUSINESS_SAMPLES[w.bizType]?.prod ?? BUSINESS_SAMPLES[7].prod;

/** Fills {biz}, {prod} and {Prod} in template text. */
export function fill(s: string, w: World): string {
  const p = product(w);
  return s.replace(/\{biz\}/g, w.bizName).replace(/\{prod\}/g, p).replace(/\{Prod\}/g, p.charAt(0).toUpperCase() + p.slice(1));
}

/** Fills the number placeholders used by generic agent tasks and events. */
export function genFill(s: string, w: World): string {
  const M = worldMoney(w), wk = Math.round(M.avg * w.volume * 0.9);
  return s
    .replace("{sales}", naira(M.avg * 7)).replace("{p1}", naira(w.items[0].p * 2))
    .replace("{wsales}", naira(wk)).replace("{wcost}", naira(wk * 0.62)).replace("{wprofit}", naira(wk * 0.38))
    .replace("{small}", naira(4500)).replace("{owed}", naira(M.owed)).replace("{owed2}", naira(M.owed * 1.4))
    .replace("{top}", w.items[0].n).replace("{min}", naira(5000));
}

export interface WeekEvent { t: string; text: string; ok: boolean; miss: string[]; m: Record<string, number> }

export function genWeek(kind: AgentKind, a: AgentConfig, w: World): WeekEvent[] {
  return (AGENTS[kind].events ?? []).map((e) => {
    const miss = e.need.filter((x) => !a.tools[x]);
    return { t: e.t, text: genFill(e.text, w), ok: !miss.length, miss, m: e.m };
  });
}

export interface MetricValue { key: string; label: string; value: number; display: string; sub: string }

export function genResult(kind: AgentKind, a: AgentConfig, w: World, events = genWeek(kind, a, w)) {
  const g = AGENTS[kind], M = worldMoney(w);
  const sum = (key: string) => events.filter((e) => e.ok).reduce((s, e) => s + (e.m[key] || 0), 0);
  const metrics: MetricValue[] = (g.metrics ?? []).map((mt) => {
    const v = sum(mt.key);
    const display =
      mt.fmt === "hrs" ? `${Number.isInteger(v) ? v : v.toFixed(1)} hrs`
      : mt.fmt === "naira" ? naira(v * 12000)
      : mt.fmt === "ownedNaira" ? naira(v * M.owed)
      : mt.fmt === "dep" ? naira(v * 5000)
      : mt.fmt === "noShows" ? String(v * 2)
      : mt.fmt === "fixed" ? mt.fixed ?? ""
      : v.toLocaleString("en-NG");
    return { key: mt.key, label: mt.label, value: v, display, sub: mt.sub };
  });
  const okN = events.filter((e) => e.ok).length;
  return { metrics, okN, total: events.length, tip: g.tip ?? "" };
}

/** Task answer for a generic agent given a task index (prototype: genTask). */
export function genTaskAnswer(kind: AgentKind, a: AgentConfig, w: World, j: number) {
  const t = AGENTS[kind].tasks[j];
  const need = t?.need ?? [];
  const miss = need.filter((x) => !a.tools[x]);
  return { ok: !miss.length, miss, text: miss.length ? null : genFill(t?.out ?? "", w) };
}
