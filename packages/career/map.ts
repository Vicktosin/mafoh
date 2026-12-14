/** Career Map and agent ranking: pure functions of the career Check-up answers. */
import { AREAS, COMMON_TASKS, roleIdOf, roleOf, type AreaId, type CareerAgentId, type CareerAnswers } from "./content";
import { CAREER_AGENTS, COMMON_AGENTS } from "./agents";

export interface CareerPart { id: AreaId; k: string; ic: string; ready: 0 | 1 | 2; note: string; pct: number; w: number }

export function careerParts(a: CareerAnswers): CareerPart[] {
  const role = roleOf(roleIdOf(a));
  const w: Record<AreaId, number> = { core: role.id === "other" ? 0 : 4, email: 2, meetings: 1, docs: 1, data: 1, research: 1, planning: 1, slides: 0.5 };
  (a.tasks ?? []).forEach((i) => { const t = role.tasks[i]; if (t) w[t.area] += t.area === "core" ? 2 : 2.5; });
  (a.common ?? []).forEach((i) => { const t = COMMON_TASKS[i]; if (t) w[t.area] += 3; });
  w.email += (a.hours ?? 1) * 1.5;
  if ((a.tools ?? []).includes(2)) w.data += 1;
  if ((a.tools ?? []).includes(4)) w.slides += 1;
  if ((a.tools ?? []).includes(5)) w.meetings += 1;
  const ids = (Object.keys(w) as AreaId[]).filter((k) => w[k] > 0).sort((x, y) => w[y] - w[x]).slice(0, 6);
  const sum = ids.reduce((s, k) => s + w[k], 0);
  return ids.map((id) => {
    const A = AREAS[id];
    const core = id === "core";
    return {
      id, k: core ? `Core ${role.short} work` : A.k, ic: A.ic, w: w[id], pct: Math.round((w[id] / sum) * 100),
      ready: core ? role.ready : A.ready,
      note: core ? (role.id === "seeker" ? "Finding, applying and preparing" : `The ${role.short} tasks only your job has`) : A.note,
    };
  });
}

const KEYWORDS: [RegExp, AreaId][] = [
  [/email|inbox|mail|message|repl|whatsapp/, "email"],
  [/meeting|minute|call|zoom|teams/, "meetings"],
  [/report|document|write|letter|memo|proposal|cv|cover/, "docs"],
  [/excel|sheet|data|number|figure|reconcil|invoice|budget/, "data"],
  [/research|find out|search|information|competitor/, "research"],
  [/plan|schedul|calendar|deadline|busy|time|organis|organiz/, "planning"],
  [/slide|presentation|powerpoint|deck|pitch/, "slides"],
  [/customer|ticket|complain|lead|sale|campaign|post|candidate|hire|job|interview|apply|file/, "core"],
];

export function problemOf(a: CareerAnswers) {
  return (a.problem ?? "").trim() || "Get more done at work with AI";
}

export function careerMap(a: CareerAnswers) {
  const P = careerParts(a);
  const q = problemOf(a).toLowerCase();
  const hit = KEYWORDS.find(([re, k]) => re.test(q) && P.some((p) => p.id === k))?.[1];
  const top = P.find((p) => p.id === hit) ?? P[0];
  return { parts: [top, ...P.filter((p) => p !== top)], top, matched: !!hit, problem: problemOf(a) };
}

export interface CareerOpp { id: CareerAgentId; title: string; s: number; impact: "High" | "Medium" | "Low"; effort: "Low" | "Medium"; common: boolean }

/** Agents ranked for this person: their job's own agents and the common ones, by the work they said takes time. */
export function careerOpportunities(a: CareerAnswers): CareerOpp[] {
  const role = roleOf(roleIdOf(a));
  const s = new Map<CareerAgentId, number>();
  const add = (id: CareerAgentId, n: number) => s.set(id, (s.get(id) ?? 0) + n);
  role.agents.forEach((id, i) => add(id, 4 - i));
  COMMON_AGENTS.forEach((id) => add(id, id === "inbox" ? 1.5 : id === "slides" ? 0.5 : 1));
  (a.tasks ?? []).forEach((i) => { const t = role.tasks[i]; if (t) add(t.agent, 2.5); });
  (a.common ?? []).forEach((i) => { const t = COMMON_TASKS[i]; if (t) add(t.agent, 3); });
  add("inbox", (a.hours ?? 1) * 0.8);
  if ((a.tools ?? []).includes(2)) add("data", 1);
  if ((a.tools ?? []).includes(4)) add("slides", 1);
  if ((a.tools ?? []).includes(5)) add("meetings", 1);
  const q = problemOf(a).toLowerCase();
  const hit = KEYWORDS.find(([re]) => re.test(q))?.[1];
  if (hit) {
    const byArea: Partial<Record<typeof hit, CareerAgentId>> = { email: "inbox", meetings: "meetings", docs: "reports", data: "data", research: "research", planning: "planner", slides: "slides", core: role.agents[0] };
    const id = byArea[hit];
    if (id) add(id, 2);
  }
  return [...s.entries()]
    .sort((x, y) => y[1] - x[1])
    .map(([id, n]) => ({ id, title: CAREER_AGENTS[id].pitch, s: n, impact: n >= 6 ? "High" : n >= 3 ? "Medium" : "Low", effort: CAREER_AGENTS[id].effort, common: CAREER_AGENTS[id].common }));
}

/** Level to start with, from how much the person already uses AI. */
export function recommendCareerLevel(a: CareerAnswers): { code: "L1" | "L2" | "CL3"; why: string } {
  if (a.ai === 2) return { code: "CL3", why: "You use AI every day, so you can go straight to building agents for your own job." };
  if (a.ai === 1) return { code: "L2", why: "You already use AI sometimes. Next is building agents that do whole tasks for you." };
  return { code: "L1", why: "You're new to AI tools, so start with the basics. You'll be using AI confidently at work within a week." };
}

/** Hours a week the picked agents could give back (from the agent catalogue). */
export function hoursBack(ids: CareerAgentId[]) {
  const m = ids.reduce((t, id) => t + CAREER_AGENTS[id].before - CAREER_AGENTS[id].after, 0);
  return Math.max(1, Math.round(m / 60));
}
