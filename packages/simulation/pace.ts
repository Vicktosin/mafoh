/**
 * Human pace (spec 8.3), the single source of step durations for both the PhonePlayer (client) and the
 * phone queue (server). From the prototype's last definitions of evDur and humanDur.
 * Low-data mode never shortens these durations.
 */
import type { PhoneEvent, Scene } from "./types";

export interface Step { s: number; e: number; launch?: boolean }
export type Ev = PhoneEvent | { t: "launch" };

const textOf = (e: Ev): string => ("text" in e && typeof e.text === "string" ? e.text : "");

/** Letter-by-letter typing time: about 38 ms per character, capped at 4.2 s. */
export function typeTime(e: Ev): number {
  const n = textOf(e).length;
  return n ? Math.min(4200, Math.max(900, n * 38)) : 0;
}

const BASE: Record<string, number> = { typing: 900, notif: 1700, in: 1400, out: 1700, say: 2100, bad: 1700, row: 800, section: 1100, like: 700, comment: 1200, reply: 1500, compose: 1300, doc: 1500, tool: 700, note: 1300, tap: 1200, launch: 1500, notif2: 1500, stat: 1100, chart: 1400 };

export function evDur(e: Ev): number {
  const len = textOf(e).length;
  if (e.t === "gen") return 3800;
  if (e.t === "result") return "kind" in e && e.kind === "video" ? 4200 : 3000;
  if (e.t === "done") return 1800;
  if (e.t === "prompt") return Math.min(5200, 1600 + len * 40);
  if (e.t === "typing") return 2200;
  if (e.t === "launch") return 2400;
  if (e.t === "tap") return 1800;
  const base = BASE[e.t] ?? 1200;
  const read = len ? Math.min(5200, 1400 + len * 38) : 0;
  return Math.max(Math.round(base * 1.7), read);
}

/** Time one step stays on screen at normal speed. Every step is at least 3 s except app launch (2.6 s). */
export function humanDur(e: Ev | undefined): number {
  if (!e) return 3000;
  if (e.t === "launch") return 2600;
  const typed = e.t === "out" || e.t === "prompt" ? typeTime(e) : 0;
  const read = Math.min(4500, 1600 + textOf(e).length * 30);
  if (typed) return Math.max(3000, typed + 1800);
  if (e.t === "typing") return 3000;
  if (e.t === "gen") return 4200;
  if (e.t === "result") return "kind" in e && e.kind === "video" ? 5200 : 3800;
  if (e.t === "notif" || e.t === "notif2") return Math.max(3400, read);
  if (e.t === "stat" || e.t === "chart") return 3200;
  return Math.max(3000, read, evDur(e));
}

export function buildSteps(scenes: Scene[] & { playN?: number }): Step[] {
  const steps: Step[] = [];
  scenes.forEach((sg, s) => {
    steps.push({ s, e: -1, launch: true });
    sg.events.forEach((_, i) => steps.push({ s, e: i }));
  });
  const n = scenes.playN;
  return n != null ? steps.filter((x) => x.s < n) : steps;
}

export const eventAt = (scenes: Scene[], st: Step): Ev | undefined => (st.launch ? { t: "launch" } : scenes[st.s]?.events[st.e]);

/** Extra time a step needs for its animations: closing the last app, opening the new one, and the tap on send. */
export function extraBefore(steps: Step[], i: number): number {
  const st = steps[i], prev = steps[i - 1];
  if (!st || !prev) return 0;
  if (st.launch) return prev.launch ? 0 : 700;
  if (prev.launch) return 450;
  return 0;
}

/** Total phone time of a scene list at normal speed, as the player plays it. */
export function phoneDurationMs(scenes: Scene[] & { playN?: number }): number {
  const steps = buildSteps(scenes);
  let ms = 0;
  steps.forEach((st, i) => {
    const ev = eventAt(scenes, st);
    ms += humanDur(ev) + extraBefore(steps, i) + (ev && (ev.t === "out" || ev.t === "prompt") ? 900 : 0);
  });
  return ms;
}
