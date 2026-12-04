/**
 * The simulated business (spec 9, sim_world). Built from the owner's business data or, when
 * missing, from a realistic sample of the same type with the owner's business name.
 */
import { BUSINESS_SAMPLES, type CheckupAnswers } from "@mafoh/funnel/content";

export interface WorldItem { n: string; p: number; stock: number; reorder: number }
export interface World {
  bizName: string;
  bizType: number;
  /** Customer messages on a busy day (from the Check-up). */
  volume: number;
  /** Check-up answers used by the impact model and scenes. */
  answers: CheckupAnswers;
  hours: string;
  delivery: string;
  fee: number;
  returns: string;
  items: WorldItem[];
  orders: { id: string; lines: string[]; total: number; delivery: boolean }[];
  handoffs: string[];
  refunds: { status: string }[];
}

export function parseList(txt: string): { n: string; p: number }[] {
  return String(txt)
    .split("\n")
    .map((l) => {
      const m = l.match(/^(.*?)[\s\-:–]+₦?\s*([\d,]+)\s*$/);
      return m ? { n: m[1].trim(), p: +m[2].replace(/,/g, "") } : null;
    })
    .filter((x): x is { n: string; p: number } => !!x);
}

const VOLUME_N = [6, 20, 60, 120];

export function makeWorld(opts: { bizName?: string; answers?: CheckupAnswers; items?: { n: string; p: number; stock?: number }[] }): World {
  const answers = opts.answers ?? {};
  const bizType = answers.type ?? 7;
  const base = opts.items?.length ? opts.items : parseList(BUSINESS_SAMPLES[bizType].list);
  const stocks = [14, 6, 0, 9, 20];
  return {
    bizName: opts.bizName?.trim() || "Your business",
    bizType,
    volume: VOLUME_N[answers.volume ?? 1],
    answers,
    hours: "8am to 8pm, Monday to Saturday",
    delivery: "Same-day delivery in town for ₦1,500 if you order before 2 pm",
    fee: 1500,
    returns: "Exchanges within 3 days with a receipt. Refunds only with the owner's approval.",
    items: base.map((x, i) => ({ n: x.n, p: x.p, stock: (x as { stock?: number }).stock ?? stocks[i % 5], reorder: 5 })),
    orders: [],
    handoffs: [],
    refunds: [],
  };
}

/** Grace Pharmacy: the seeded demo business (spec 14.10). */
export const DEMO_ANSWERS: CheckupAnswers = { type: 0, size: 1, channels: [0, 1], volume: 1, time: [0, 2], prices: 0, posts: 0, ai: 1, problem: "Customers message me all day and I can't reply fast enough" };
export const demoWorld = () => makeWorld({ bizName: "Grace Pharmacy", answers: DEMO_ANSWERS });
