import { describe, it, expect } from "vitest";
import { demoWorld } from "@mafoh/simulation/world";
import { LEVEL1 } from "./level1";
import { evaluate } from "./evaluate";
import { bizVars } from "./fill";
import { DEFAULT_RULES, finalStars, starsFor } from "./stars";

const w = demoWorld();
const ctx = { vars: bizVars(w), products: w.items.map((i) => i.n), world: w };
const M = Object.fromEntries(LEVEL1.map((m) => [m.id, m]));
const run = (id: string, answers: unknown) => {
  const def = M[id];
  const e = evaluate(def, answers, ctx);
  return { e, s: finalStars({ got: e.got, th: def.success.th, rules: DEFAULT_RULES.L1, privateData: e.privateData }) };
};

// Model answers ("Show me how") and a beginner's partial answers for every Level 1 mission.
const BEST: Record<string, unknown> = {
  "L1-01": ["myth", "fact", "myth", "fact", "myth", "fact"],
  "L1-02": [2],
  "L1-03": ["studio", "askai", "askai", "askai", "studio", "phone"],
  "L1-04": ["give", "give", "give", "keep", "keep", "with", "give", "with", "keep", "give"],
  "L1-05": { prompt: "Write a short friendly reply to Aisha: Paracetamol is ₦800 and we deliver today" },
  "L1-06": { prompt: "Using my examples, write a short caption about Paracetamol at ₦800 in the same style", attached: true, edits: ["Add the price", "End with a question"] },
  "L1-07": { parts: ["prices", "hours", "returns"], on: true },
  "L1-08": ["send", "fix", "fix", "send", "block"],
  "L1-09": ["l2", "l3", "name", "total"],
  "L1-10": [true, true, true, true, false, false, false],
  "L1-11": { product: 0, price: true, brand: true, flyer: true, video: true, posted: true },
  "L1-12": ["price", "delivery", "caption", "invoice", "thanks"].map((saved) => ({ saved })),
};
const PARTIAL: Record<string, unknown> = {
  "L1-01": ["myth", "fact", "myth", "myth", "fact", "myth"],
  "L1-02": [0, 1, 3],
  "L1-03": ["askai", "askai", "askai", "askai", "askai", "askai"],
  "L1-04": Array(10).fill("with"),
  "L1-05": { prompt: "pls reply wit price of paracetmol" },
  "L1-06": { prompt: "caption for paracetamol", attached: false, edits: ["Add the price"] },
  "L1-07": { parts: ["prices", "hours"], on: true },
  "L1-08": ["send", "fix", "send", "send", "block"],
  "L1-09": ["l2", "total"],
  "L1-10": [true, true, false, false, false, false, true],
  "L1-11": { product: 0, price: true, brand: false, flyer: true, video: false, posted: false },
  "L1-12": [{ saved: "price" }, { saved: "delivery" }, { prompt: "write caption for new vitamin c stock, short" }, { saved: "thanks" }, { saved: "thanks" }],
};

describe("Level 1 missions", () => {
  it("has all 12 missions", () => expect(LEVEL1.map((m) => m.lesson)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]));
  for (const m of LEVEL1) {
    it(`${m.id} ${m.title}: model answer gets 3 stars, a beginner's try still passes`, () => {
      const best = run(m.id, BEST[m.id]);
      expect(best.s.stars).toBe(3);
      const part = run(m.id, PARTIAL[m.id]);
      expect(part.s.passed).toBe(true);
      expect(part.e.wentWell.length).toBeGreaterThan(10);
      for (const t of [best.e.wentWell, part.e.wentWell, part.e.improve ?? ""]) expect(t).not.toMatch(/\b(wrong answer|failed|bad job|you failed)\b/i);
    });
  }
  it("a vague prompt loses the sale politely and the retry wins it back", () => {
    const lose = run("L1-05", { prompt: "reply" });
    expect(lose.s.passed).toBe(false);
    expect(lose.e.phone.find((p) => p.who === "Aisha")?.text).toMatch(/another shop. Thank you/);
    const win = run("L1-05", { prompt: "reply aisha with paracetamol price, friendly" });
    expect(win.e.phone.some((p) => p.app === "Dum bank")).toBe(true);
  });
  it("private data lowers the stars, warns gently and still passes", () => {
    const r = run("L1-10", [true, true, true, true, false, true, false]);
    expect(r.s.passed).toBe(true);
    expect(r.s.warning).toMatch(/Careful/);
    expect(r.s.stars).toBeLessThan(3);
  });
  it("missed drafts cause small, polite consequences in the phone", () => {
    const r = run("L1-08", ["send", "send", "send", "send", "send"]);
    expect(r.e.phone.some((p) => p.app === "Dum bank" && /Refund/.test(p.text))).toBe(true);
    expect(r.e.phone.every((p) => p.tone !== "good" || p.who === "Aisha")).toBe(true);
    expect(starsFor(0, M["L1-08"].success.th)).toBe(0);
  });
});
