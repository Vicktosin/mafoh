/** Business Map and opportunity rules (spec 5.2), ported from the prototype's PARTS and OPPS. Pure functions. */
import { CHECKUP_QUESTIONS, type CheckupAnswers, GOALS, type GoalId } from "./content";
import type { AgentKind } from "@mafoh/agents/catalogue";
import { mainNeed } from "./understand";

/** A Check-up question by id (questions can be added or reordered without breaking the map). */
const Q = (id: (typeof CHECKUP_QUESTIONS)[number]["id"]) => CHECKUP_QUESTIONS.find((q) => q.id === id)!;

/**
 * How soon to use AI on a part of the business, by MapPart.ready: [priority, what to do, chip colour, one-line why].
 * Worded as a plain instruction so an owner knows what to do with it.
 */
export const READY: [string, string, "mint" | "sun" | "lilac", string][] = [
  ["High priority", "Use AI here now", "mint", "AI can take a big part of this off your hands, starting now."],
  ["Medium priority", "Use AI after the basics", "sun", "AI can help here once a few basics are in place, like a written price list."],
  ["Low priority", "Explore AI later", "lilac", "Fix the bigger parts first. AI can help here later on."],
];

export interface MapPart {
  k: string;
  ic: string;
  w: number;
  ready: 0 | 1 | 2;
  note: string;
  pct: number;
}

const VOLUME_N = [6, 20, 60, 120];
export const volumeN = (a: CheckupAnswers) => VOLUME_N[a.volume ?? 1];
export const bizType = (a: CheckupAnswers) => a.type ?? 7;
const has = (a: CheckupAnswers, id: "time" | "channels", i: number) => (a[id] ?? []).includes(i);

export function mapParts(a: CheckupAnswers): MapPart[] {
  const t = (i: number) => has(a, "time", i);
  const v = volumeN(a);
  const P: Omit<MapPart, "pct">[] = [
    { k: "Customers", ic: "Customers", w: 3 + (t(0) ? 4 : 0) + (v >= 60 ? 2 : 0), ready: has(a, "channels", 0) || has(a, "channels", 1) ? 0 : 1, note: `${Q("volume").opts[a.volume ?? 1]} messages on a busy day` },
    { k: "Marketing", ic: "Marketing", w: 2 + (t(1) ? 4 : 0), ready: 0, note: `You post: ${Q("posts").opts[a.posts ?? 0].toLowerCase()}` },
    { k: "Sales and prices", ic: "Sales", w: 2 + (t(2) ? 4 : 0) + (a.prices === 0 ? 2 : 0), ready: a.prices === 0 ? 1 : 0, note: `Prices shared ${["from memory", "from a written list", "from a catalogue", "from a spreadsheet"][a.prices ?? 0]}` },
    { k: "Stock and operations", ic: "Stock", w: 1 + (t(3) ? 4 : 0), ready: 1, note: t(3) ? "Takes a lot of your time" : "Day-to-day running" },
    { k: "Money", ic: "Money", w: 1 + (t(5) ? 4 : 0), ready: 2, note: t(5) ? "Bookkeeping takes a lot of your time" : "Records and payments" },
  ];
  if ((a.size ?? 0) > 0) P.push({ k: "People", ic: "People", w: 1 + (t(4) ? 3 : 0), ready: 1, note: `${Q("size").opts[a.size!]} people` });
  const sum = P.reduce((s, p) => s + p.w, 0);
  return P.map((p) => ({ ...p, pct: Math.round((p.w / sum) * 100) }));
}

const KEYWORDS: [RegExp, string][] = [
  [/customer|message|repl|whatsapp|chat|complain|enquir|respond/, "Customers"],
  [/post|market|instagram|follower|advert|social|promot|visib|new customer/, "Marketing"],
  [/price|sell|sales|order|invoice|quote|buyer/, "Sales and prices"],
  [/stock|supplier|deliver|inventor|dispatch|operation/, "Stock and operations"],
  [/money|profit|debt|owe|record|account|bookkeep|cash|loss/, "Money"],
  [/staff|worker|employee|team/, "People"],
];

/** The map part for each "time" option (the owner's problems), by its index. */
const PART_FOR: string[] = ["Customers", "Marketing", "Sales and prices", "Stock and operations", "People", "Money", "Customers", "Money", "Marketing", "Stock and operations", "Stock and operations", "Customers", "Money", "Sales and prices", "Marketing", "Money"];

export function problemText(a: CheckupAnswers, goal?: GoalId | null): string {
  return (a.problem ?? "").trim() || GOALS.find((g) => g.id === goal)?.label || "Grow my business with AI";
}

/** Parts sorted with the matched part (from the problem text) first. */
export function buildMap(a: CheckupAnswers, goal?: GoalId | null) {
  const P = mapParts(a).sort((x, y) => y.pct - x.pct);
  const q = problemText(a, goal).toLowerCase();
  const need = mainNeed(q);
  const fromNeed = need != null ? PART_FOR[need] : undefined;
  const hit = (fromNeed && P.some((p) => p.k === fromNeed) ? fromNeed : undefined)
    ?? KEYWORDS.find(([re, k]) => re.test(q) && P.some((p) => p.k === k))?.[1];
  const top = P.find((p) => p.k === hit) ?? P[0];
  const parts = [top, ...P.filter((p) => p !== top)];
  return { parts, top, matched: !!hit, problem: problemText(a, goal) };
}

export interface Opportunity {
  id: AgentKind;
  title: string;
  s: number;
  effort: "Low" | "Medium";
  impact: "High" | "Medium" | "Low";
}

/** The agent that answers each "time" option (the owner's problems), by its index. */
const AGENT_FOR: AgentKind[] = ["wa", "cs", "sb", "ops", "staff", "fin", "book", "fin", "ads", "ops", "ops", "wa", "comply", "web", "follow", "advisor"];

export function opportunities(a: CheckupAnswers): Opportunity[] {
  const t = (i: number) => has(a, "time", i);
  const v = volumeN(a), bt = bizType(a);
  // The problem the owner named comes first: what they wrote outranks guesses from volume and channels.
  const lead = mainNeed(a.problem ?? "") ?? a.time?.[0] ?? null;
  const want = lead != null ? AGENT_FOR[lead] : null;
  const growth = lead === 8;
  const o: Omit<Opportunity, "impact">[] = [
    { id: "wa", title: "Answer routine customer questions with a reply assistant", s: (v >= 20 ? 3 : 2) + (t(0) ? 2 : 0) + (t(11) ? 1 : 0) + (has(a, "channels", 0) ? 1 : 0) + 0.5, effort: "Low" },
    { id: "cs", title: growth ? "Win new customers with a week of posts in your own voice" : "Make a week of posts in your own voice", s: ((a.posts ?? 0) <= 1 ? 3 : 1) + (t(1) ? 2 : 0) + (t(8) ? 2 : 0), effort: "Low" },
    { id: "ads", title: "Run Facebook, Instagram and Google ads that bring messages, inside your budget", s: 1.5 + (t(8) ? 3 : 0), effort: "Medium" },
    { id: "sb", title: "Quote prices and take orders from your own price list", s: (a.prices === 0 ? 3 : a.prices === 1 ? 2 : 1) + (t(2) ? 2 : 0), effort: "Medium" },
    { id: "ops", title: "Never run out: watch stock and do the admin", s: 1 + (t(3) ? 3 : 0) + (t(10) ? 2 : 0) + (t(9) ? 1 : 0), effort: "Low" },
    { id: "web", title: "Get a website that takes orders, built for you", s: (has(a, "channels", 4) ? 1 : 4) + (t(13) ? 2 : 0), effort: "Low" },
    { id: "fin", title: "Know your profit and collect money owed", s: 2 + (t(5) ? 3 : 0) + (t(7) ? 3 : 0), effort: "Low" },
    { id: "follow", title: "Bring back customers who stopped buying", s: 3 + (t(14) ? 3 : 0) + (t(8) ? 1 : 0), effort: "Low" },
    { id: "book", title: "Fill your calendar and cut no-shows", s: ([3, 6].includes(bt) ? 5 : 1) + (t(6) ? 4 : 0), effort: "Low" },
    { id: "staff", title: "Rosters and staff questions, handled", s: (a.size ?? 0) > 0 ? 2 + (t(4) ? 2 : 0) : 0.5, effort: "Medium" },
    { id: "advisor", title: "Weekly advice from your own numbers", s: 2.5 + (t(15) ? 3 : 0), effort: "Low" },
    { id: "comply", title: "Receipts, records and deadlines in order", s: 1.5 + (t(12) ? 3 : 0), effort: "Low" },
  ];
  for (const x of o) {
    if (x.id === want) x.s += 5;
    // Short of customers: ads lead (above); a website and winning back past buyers also bring sales.
    if (growth && (x.id === "web" || x.id === "follow")) x.s += 1.5;
  }
  return o
    .sort((x, y) => y.s - x.s)
    .map((x) => ({ ...x, impact: x.s >= 5 ? "High" : x.s >= 3 ? "Medium" : "Low" }));
}
