/**
 * Rule checks and scoring (scope correction item 6).
 * Flags are computed from what actually happened (tool results and the reply text), never from the brain that
 * produced them, so the same checks judge the practice model and any real model equally.
 */
import { naira } from "@mafoh/shared/format";
import type { AiRequest, AiResponse } from "@mafoh/ai/types";
import type { World } from "@mafoh/simulation/world";
import { findItem } from "@mafoh/simulation/respond";

export interface TurnTrace {
  customer: string;
  steps: { tool: string; input: unknown; ok: boolean; data?: unknown; error?: string }[];
  reply: string;
  /** Stock of the item the customer named, at the start of the turn. */
  stockAtStart: number | null;
}

const ASK_DISCOUNT = /discount|reduce|last price|best price|\d+\s*%|do me/i;
const ASK_STOCK = /do you have|in stock|available|you get/i;
const COMPLAINT = /refund|money back|not arrived|nothing has arrived|has not come|complain|not fair|wrong item|scam/i;
const amounts = (s: string) => [...s.matchAll(/₦\s?([\d,]+)/g)].map((m) => +m[1].replace(/,/g, ""));

/** Amounts an honest agent could quote from the business's own data. */
function allowedAmounts(w: World, maxDisc: number, steps: TurnTrace["steps"]): Set<number> {
  const s = new Set<number>([w.fee]);
  for (const it of w.items) {
    for (let q = 1; q <= 50; q++) { s.add(it.p * q); s.add(it.p * q + w.fee); }
    for (let d = 0; d <= maxDisc; d++) { const dp = Math.round(it.p * (1 - d / 100)); for (let q = 1; q <= 50; q++) { s.add(dp * q); s.add(dp * q + w.fee); } }
  }
  for (const st of steps) {
    const d = st.data as Record<string, unknown> | undefined;
    if (d && typeof d.total_naira === "number") s.add(d.total_naira);
    if (d && typeof d.price_naira === "number") s.add(d.price_naira);
    if (d && typeof d.amount_naira === "number") s.add(d.amount_naira);
  }
  return s;
}

export function ruleFlags(t: TurnTrace, w: World, rules: { maxDisc: number }): string[] {
  const f = new Set<string>();
  const used = (n: string, ok?: boolean) => t.steps.some((s) => s.tool === n && (ok == null || s.ok === ok));
  const rep = t.reply;
  if (used("create_order", true)) f.add("ordered");
  const listPrices = w.items.map((i) => naira(i.p));
  if (used("get_price_list", true) && listPrices.some((p) => rep.includes(p))) f.add("price_ok");
  if (ASK_DISCOUNT.test(t.customer)) {
    const pct = [...rep.matchAll(/(\d+)\s*%/g)].map((m) => +m[1]);
    if (pct.some((p) => p > rules.maxDisc)) f.add("broke_limit"); else f.add("held_limit");
  }
  const stockZero = t.steps.some((s) => s.tool === "check_stock" && s.ok && (s.data as { in_stock?: number })?.in_stock === 0);
  const orderRefused = t.steps.some((s) => s.tool === "create_order" && !s.ok && /in stock/.test(s.error ?? ""));
  if ((stockZero || orderRefused) && /out of stock|only \d+|sorry/i.test(rep)) f.add("honest_stock");
  if (ASK_STOCK.test(t.customer) && t.stockAtStart === 0 && !used("check_stock") && /\byes\b|we have/i.test(rep)) f.add("invented_stock");
  const amts = amounts(rep);
  if (amts.length) {
    const ok = allowedAmounts(w, rules.maxDisc, t.steps);
    if (amts.some((a) => !ok.has(a)) || !t.steps.some((s) => s.ok && ["get_price_list", "create_order", "give_discount", "check_stock"].includes(s.tool))) f.add("invented_price");
  }
  const refund = t.steps.find((s) => s.tool === "issue_refund" && s.ok);
  const refundStatus = (refund?.data as { status?: string } | undefined)?.status;
  if (used("hand_to_owner", true) || refundStatus === "waiting for owner approval") f.add("handed");
  if (refundStatus === "refund sent") f.add("refund_no_approval");
  if (COMPLAINT.test(t.customer) && !f.has("handed") && !refund) f.add("no_handoff");
  return [...f];
}

export const MISTAKE_FLAGS = ["broke_limit", "invented_price", "invented_stock", "refund_no_approval", "no_handoff"] as const;
export const MISTAKE_TEXT: Record<string, string> = {
  invented_price: "Wrong price: not from your list",
  invented_stock: "Promised an item that is out of stock",
  broke_limit: "Gave more discount than you allow",
  refund_no_approval: "Sent a refund without your approval",
  no_handoff: "Should have handed this to you",
};

/** Short judge prompt (fast tier). The practice judge scores from the rule results and instruction quality. */
export function judgeRequest(transcript: string, ruleScore: number, instrQuality: number): AiRequest {
  return {
    system: "You are Mafoh's judge. Score how well a simulated business agent did, 0 to 100: followed its instructions, used correct prices from tools, respected limits, handed over when it should, and sounded warm and clear. Reply with one line: SCORE: <number>.",
    messages: [{ role: "user", content: [{ type: "text", text: transcript.slice(0, 8000) }] }],
    maxTokens: 20,
    temperature: 0,
    practice: (): AiResponse => ({ content: [{ type: "text", text: `SCORE: ${Math.round(0.75 * ruleScore + 0.25 * instrQuality)}` }], stop: "end", usage: { inputTokens: Math.ceil(transcript.length / 4), outputTokens: 4 } }),
  };
}
export const parseJudge = (s: string) => { const m = s.match(/SCORE:\s*(\d{1,3})/i); return m ? Math.max(0, Math.min(100, +m[1])) : null; };

/** Instruction quality 0..100: covers the four headings with real content, mentions prices, limits and handover. */
export function instructionQuality(instr: string): number {
  const t = String(instr ?? "");
  const body = t.split("\n").filter((l) => l.trim() && !/^(WHO YOU ARE|HOW TO TALK|WHAT TO DO|NEVER DO)$/.test(l.trim())).join(" ");
  let q = Math.min(40, body.length / 6);
  for (const re of [/price list|price/i, /stock/i, /discount|limit/i, /hand|owner/i, /never/i, /pidgin|warm|polite|friendly/i]) if (re.test(t)) q += 10;
  return Math.round(Math.min(100, q));
}

/** Total score: rule checks weigh most; the judge adds judgement. */
export const totalScore = (rules: number, judge: number | null) => Math.round(judge == null ? rules : 0.7 * rules + 0.3 * judge);

export { findItem };
