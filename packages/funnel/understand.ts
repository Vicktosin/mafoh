/**
 * Turns what an owner typed or said (business, ideal customers, problems) into the structured Check-up answers the
 * Business Map uses. These keyword rules always work, offline and free; the server refines the result with an AI
 * model when one is set up in admin (app/actions/understand.ts). Anything not mentioned falls back to a middle value.
 */
import { CHECKUP_QUESTIONS, TYPE_OTHER, type CheckupAnswers } from "./content";

export interface BusinessTexts { about: string; ideal: string; problem: string }

const TYPE_RULES: [RegExp, number][] = [
  [/pharm|chemist|drug|medic|health|clinic|hospital/, 0],
  [/fashion|cloth|wear|tailor|fabric|ankara|shoe|bag|boutique|thrift|jewel/, 1],
  [/food|cater|restaurant|kitchen|bak|cake|snack|chop|drink|jollof|eatery|bukka/, 2],
  [/salon|hair|beauty|barb|nail|makeup|lash|spa|skincare|cosmetic/, 3],
  [/shop|supermarket|provision|store|retail|mart|wholesale|distribut/, 4],
  [/logistic|deliver|dispatch|courier|haulage|transport/, 5],
  [/school|train|tutor|lesson|academ|educat|course|teach/, 6],
];

const CHANNEL_RULES: [RegExp, number][] = [
  [/whatsapp/, 0], [/instagram|insta\b/, 1], [/call|phone/, 2], [/walk.?in|in person|physical shop|come to (the|my) (shop|store)/, 3],
  [/website|online store/, 4], [/facebook/, 5], [/tiktok/, 6], [/jumia|jiji|konga|marketplace/, 7], [/referr|word of mouth|recommend/, 8],
];

/** Index in the "time" question, with the words that point to it. */
export const TIME_RULES: [RegExp, number][] = [
  [/repl|message|enquir|\bdms?\b|respond|answer/, 0], [/post|content|social|caption/, 1], [/price|invoice|quote/, 2],
  [/stock|inventor|run out|restock/, 3], [/staff|worker|employee|roster/, 4], [/bookkeep|record|account|profit|expens/, 5],
  [/appoint|\bbook(s|ed|ing)?\b|schedul|no.?show|(don'?t|didn'?t|never|not) (show|turn) up/, 6], [/owe|debt|credit|chase|unpaid/, 7],
  [/(new|more|enough|few|no|not many|lack of|fewer|get(ting)?|find(ing)?|attract(ing)?|reach(ing)?) (new |more )?(customers?|clients?|buyers?)|customers? (are|is) (few|not coming|low)|leads\b|patronage|low sales|sales (are|is|have been) (low|slow|down|poor|bad)|not selling|no sales|visib|awareness|\bmarketing\b|advertis|promot/, 8],
  [/deliver|dispatch|rider/, 9], [/supplier/, 10], [/complain|return|refund|angry/, 11], [/paper|receipt|document/, 12],
  [/website|online store/, 13], [/old customer|come back|repeat|loyal/, 14], [/plan|decid|strategy/, 15],
];

/**
 * The owner's main problem, as an index in the "time" question: the matching rule whose words come first in what
 * they wrote, so "we don't have enough customers" means finding customers even if replies are mentioned later.
 */
export function mainNeed(problem: string): number | null {
  const p = problem.toLowerCase();
  let best: { at: number; i: number } | null = null;
  for (const [re, i] of TIME_RULES) {
    const m = re.exec(p);
    if (m && (!best || m.index < best.at)) best = { at: m.index, i };
  }
  return best?.i ?? null;
}

export function inferBusiness(x: BusinessTexts, ai?: number): CheckupAnswers {
  const about = x.about.toLowerCase(), all = `${x.about} ${x.ideal} ${x.problem}`.toLowerCase(), prob = x.problem.toLowerCase();
  const has = (re: RegExp) => re.test(all);
  const type = TYPE_RULES.find(([re]) => re.test(about))?.[1] ?? TYPE_RULES.find(([re]) => re.test(all))?.[1] ?? TYPE_OTHER;
  const channels = CHANNEL_RULES.filter(([re]) => re.test(all)).map(([, i]) => i);
  // The main problem first, then anything else the problem text mentions; never a guess when nothing matches.
  const lead = mainNeed(prob);
  let time = TIME_RULES.filter(([re]) => re.test(prob)).map(([, i]) => i);
  if (!time.length) time = TIME_RULES.filter(([re]) => re.test(all)).map(([, i]) => i);
  if (lead != null) time = [lead, ...time.filter((i) => i !== lead)];
  const num = (re: RegExp) => { const m = all.match(re); return m ? Number(m[1].replace(/,/g, "")) : null; };
  const msgs = num(/(\d[\d,]*)\s*\+?\s*(?:messages|chats|dms|enquiries|customers a day|orders a day)/);
  const volume = msgs != null ? (msgs < 10 ? 0 : msgs < 30 ? 1 : msgs <= 100 ? 2 : 3) : has(/too many messages|all day|can'?t (keep up|reply)|overwhelm/) ? 2 : 1;
  const staff = num(/(\d+)\s*(?:staff|workers|employees)/);
  const size = has(/just me|by myself|alone|one.?man|solo/) ? 0 : staff != null ? (staff + 1 <= 5 ? 1 : staff + 1 <= 20 ? 2 : staff + 1 <= 50 ? 3 : 4) : has(/staff|workers|employees|my team/) ? 1 : 0;
  const prices = has(/spreadsheet|excel/) ? 3 : has(/catalog/) ? 2 : has(/price list|menu/) ? 1 : 0;
  const posts = has(/(don'?t|never|rarely|hardly) post/) ? 0 : has(/post (every|each) day|daily/) ? 3 : has(/post/) ? 1 : 0;
  return {
    type, ...(type === TYPE_OTHER ? { typeOther: x.about.trim().split(/[.,\n]/)[0].slice(0, 120) } : {}),
    about: x.about.trim().slice(0, 1200), ideal: x.ideal.trim().slice(0, 1200), problem: x.problem.trim().slice(0, 1200),
    channels: channels.length ? channels : [0], time: time.slice(0, 3),
    volume, size, prices, posts, ai: ai ?? 0,
  };
}

/** Keeps only answers from the AI model whose indexes fit the questions. */
export function clampBusiness(a: Record<string, unknown>): Partial<CheckupAnswers> {
  const n = (id: string) => CHECKUP_QUESTIONS.find((q) => q.id === id)!.opts.length;
  const one = (v: unknown, id: string) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < n(id) ? v : undefined);
  const many = (v: unknown, id: string, max = 99) => {
    if (!Array.isArray(v)) return undefined;
    const ok = [...new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x < n(id)))].slice(0, max);
    return ok.length ? ok : undefined;
  };
  const out: Partial<CheckupAnswers> = { type: one(a.type, "type"), size: one(a.size, "size"), volume: one(a.volume, "volume"), prices: one(a.prices, "prices"), posts: one(a.posts, "posts"), channels: many(a.channels, "channels"), time: many(a.time, "time", 3) };
  if (typeof a.typeOther === "string" && a.typeOther.trim()) out.typeOther = a.typeOther.trim().slice(0, 120);
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined)) as Partial<CheckupAnswers>;
}
