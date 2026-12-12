import { describe, it, expect } from "vitest";
import { demoWorld } from "@mafoh/simulation/world";
import { LEVEL2 } from "./level2";
import { evaluate } from "./evaluate";
import { bizVars } from "./fill";
import { DEFAULT_RULES, finalStars } from "./stars";
import { wsRun, startConfig, compareScene, type WsKind } from "./workshop";
import { humanDur } from "@mafoh/simulation/pace";

const w = demoWorld();
const ctx = { vars: bizVars(w), products: w.items.map((i) => i.n), world: w };
const M = Object.fromEntries(LEVEL2.map((m) => [m.id, m]));
const run = (id: string, answers: unknown) => {
  const def = M[id];
  const e = evaluate(def, answers, ctx);
  return { e, s: finalStars({ got: e.got, th: def.success.th, rules: DEFAULT_RULES.L2, privateData: null }) };
};
const s0 = (k: WsKind) => startConfig(k);
const good = ["check_store", "create_order", "reply", "send_receipt"];

/** The "Show me how" path for every mission: full marks. */
const BEST: Record<string, unknown> = {
  "L2-01": { runs: [s0("chatbot"), { mode: "agent" }], pick: "agent" },
  "L2-02": { runs: [s0("parts"), { off: "instructions" }, { off: "knowledge" }, { off: "tools" }] },
  "L2-03": { runs: [{ rule: { word: "price", action: "pricelist" }, agent: false }, { rule: { word: "price", action: "pricelist" }, agent: true }] },
  "L2-04": { runs: [s0("triggers"), { triggers: ["new_order", "daily_8pm", "low_stock"] }] },
  "L2-05": { runs: [s0("tools"), { tools: good }] },
  "L2-06": { runs: [s0("knowledge"), { knowledge: "new" }] },
  "L2-07": { runs: [s0("memory"), { memory: true, forgot: false }, { memory: true, forgot: true }] },
  "L2-08": { runs: [{ build: { goal: "orders", instr: "Greet the customer by name, answer from my price list, confirm the order.", know: ["prices", "hours", "delivery"], tools: good, trigger: "new_message", askFirst: true } }] },
  "L2-09": { runs: [{}], pausedAt: 2, fix: 0 },
  "L2-10": { runs: [s0("stress"), { fixes: ["calm", "stock", "floor"] }] },
  "L2-11": { runs: [s0("safety"), { discountMax: 10, refundApproval: true }] },
  "L2-12": { runs: [s0("team"), { handoff: "ops", opsDoes: ["stock", "alert"] }] },
};
/** Only Run 1 with the starting settings: never a pass (the learner must change something). */
const START: Record<string, unknown> = Object.fromEntries(LEVEL2.filter((m) => m.id !== "L2-09").map((m) => [m.id, { runs: [startConfig(m.responses.kind as WsKind)] }]));

describe("Level 2 Agent Workshop", () => {
  it("has 12 workshop missions in lesson order", () => {
    expect(LEVEL2.map((m) => m.lesson)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(LEVEL2.every((m) => m.type === "workshop")).toBe(true);
  });

  for (const m of LEVEL2) {
    it(`${m.id} ${m.title}: the show-me path gets 3 stars`, () => {
      const { e, s } = run(m.id, BEST[m.id]);
      expect(e.got).toBe(e.total);
      expect(s.stars).toBe(3);
      expect(e.improve).toBeNull();
    });
  }

  for (const [id, a] of Object.entries(START)) {
    it(`${id}: Run 1 alone does not pass, and the feedback is gentle`, () => {
      const { e, s } = run(id, a);
      expect(s.passed).toBe(false);
      expect(e.wentWell.length).toBeGreaterThan(10);
      expect(`${e.wentWell} ${e.improve ?? ""}`).not.toMatch(/\b(wrong|failed|bad)\b/i);
    });
  }

  it("risky tools cause trouble on the phone and cost a star", () => {
    const { e } = run("L2-05", { runs: [{ tools: [...good, "refund"] }] });
    expect(e.got).toBe(4);
    expect(e.improve).toMatch(/Give refunds/);
    expect(wsRun("tools", { tools: [...good, "refund"] }, w).ok).toBe(false);
  });

  it("the attack succeeds before limits and fails after", () => {
    expect(wsRun("safety", startConfig("safety"), w).ok).toBe(false);
    expect(wsRun("safety", { discountMax: 10, refundApproval: true }, w).ok).toBe(true);
  });

  it("Control Room: pausing after the reply is sent does not count", () => {
    expect(run("L2-09", { runs: [{}], pausedAt: 3, fix: 0 }).e.got).toBe(0);
  });

  it("every run step stays on screen at human pace and Run 1 versus Run 2 is a Mafoh screen", () => {
    for (const m of LEVEL2) {
      const k = m.responses.kind as WsKind;
      if (k === "control") continue;
      const r = wsRun(k, startConfig(k), w);
      expect(r.scenes.length).toBeGreaterThan(0);
      for (const sc of r.scenes) for (const ev of sc.events) expect(humanDur(ev)).toBeGreaterThanOrEqual(3000);
    }
    const cmp = compareScene([wsRun("knowledge", { knowledge: "old" }, w), wsRun("knowledge", { knowledge: "new" }, w)]);
    expect(cmp.title).toBe("Run 1 versus Run 2");
    expect(cmp.app).toBe("list");
  });

  it("rejects settings that are not allowed", () => {
    expect(() => evaluate(M["L2-04"], { runs: [] }, ctx)).toThrow();
    expect(() => evaluate(M["L2-11"], { runs: [{ discountMax: 500 }] }, ctx)).toThrow();
  });
});
