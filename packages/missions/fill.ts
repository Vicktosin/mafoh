/** Fills mission text with the learner's own business (shared by server and client). */
import { naira } from "@mafoh/shared/format";

export interface BizVars { biz: string; prod: string; price: string; prod2: string; price2: string; wrong2: string; diff2: string; fee: string; hours: string; delivery: string; p: number; p2: number }

export function bizVars(w: { bizName: string; items: { n: string; p: number }[]; fee: number; hours: string; delivery: string }): BizVars {
  const a = w.items[0] ?? { n: "your best seller", p: 5000 }, b = w.items[1] ?? a;
  const wrong = Math.round((b.p * 1.25) / 50) * 50;
  return {
    biz: w.bizName, prod: a.n, price: naira(a.p), prod2: b.n, price2: naira(b.p), wrong2: naira(wrong), diff2: naira(wrong - b.p),
    fee: naira(w.fee), hours: w.hours, delivery: w.delivery, p: a.p, p2: b.p,
  };
}

export function fill(text: string, v: BizVars): string {
  return String(text ?? "").replace(/\{(biz|prod2|price2|prod|price|wrong2|diff2|fee|hours|delivery)\}/g, (_, k: keyof BizVars) => String(v[k]));
}

/** Fills every string inside a JSON-like value. */
export function fillDeep<T>(v: T, vars: BizVars): T {
  if (typeof v === "string") return fill(v, vars) as T;
  if (Array.isArray(v)) return v.map((x) => fillDeep(x, vars)) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fillDeep(x, vars)])) as T;
  return v;
}

/** Checker mission (L1-09): an AI-made price list and invoice with 4 errors, built from the learner's own records. */
export function checkerLines(w: { bizName: string; items: { n: string; p: number }[] }) {
  const a = w.items[0] ?? { n: "Item A", p: 5000 }, b = w.items[1] ?? a, c = w.items[2] ?? b;
  return {
    list: [
      { id: "l1", text: `${a.n}: ${naira(a.p)}`, error: false },
      { id: "l2", text: `${b.n}: ${naira(Math.round((b.p * 1.3) / 50) * 50)}`, error: true, why: `Your Store says ${naira(b.p)}.` },
      { id: "l3", text: "Gold wristwatch: ₦45,000", error: true, why: "You don't sell this. AI made it up." },
      { id: "l4", text: `${c.n}: ${naira(c.p)}`, error: false },
    ],
    invoice: [
      { id: "name", text: "Invoice for: Chinedi Okafor", error: true, why: "The customer is Chinedu Okafor." },
      { id: "qty", text: `2 × ${a.n} at ${naira(a.p)}`, error: false },
      { id: "total", text: `Total: ${naira(a.p * 2 + 1000)}`, error: true, why: `2 × ${naira(a.p)} is ${naira(a.p * 2)}.` },
    ],
  };
}
