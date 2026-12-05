import { describe, it, expect } from "vitest";
import { callAi, router, type AiSettings, type CallRecord, type GatewayDeps } from "./gateway";
import { practiceProvider } from "./providers/practice";
import { toAnthropicBody, fromAnthropic } from "./providers/anthropic";
import { AiCapError, AiUnavailableError, type AiRequest, type AiResponse, type Provider } from "./types";

const ok = (text: string): AiResponse => ({ content: [{ type: "text", text }], stop: "end", usage: { inputTokens: 1000, outputTokens: 500 } });

function fakeProvider(id: string, behaviour: (model: string, n: number) => AiResponse | "fail" | "hang"): Provider & { calls: string[] } {
  const calls: string[] = [];
  return {
    id, calls, available: () => true,
    call(model, _req, signal) {
      calls.push(model);
      const b = behaviour(model, calls.length);
      if (b === "fail") return Promise.reject(new Error("boom"));
      if (b === "hang") return new Promise((_, rej) => signal.addEventListener("abort", () => rej(new Error("aborted"))));
      return Promise.resolve(b);
    },
  };
}

function deps(over: Partial<AiSettings>, providers: Record<string, Provider>, spent = { user: 0, global: 0 }) {
  const records: CallRecord[] = [];
  const s: AiSettings = {
    tiers: { strong: { main: "practice:rules-v1", backup: "practice:rules-v1" }, fast: { main: "practice:rules-v1", backup: "practice:rules-v1" } },
    prices: {}, userDailyCapKobo: 50_000, globalDailyCapKobo: 5_000_000, timeoutMs: 200, ...over,
  };
  const d: GatewayDeps = { settings: async () => s, providers: { practice: practiceProvider, ...providers }, record: async (r) => { records.push(r); }, spentToday: async () => spent };
  return { d, records, s };
}

const req = (practice?: AiRequest["practice"]): AiRequest => ({ system: "s", messages: [{ role: "user", content: [{ type: "text", text: "hi" }] }], maxTokens: 100, practice });

describe("router", () => {
  it("sends agent turns to strong and everything else to fast", () => {
    expect(router("agent")).toBe("strong");
    expect(router("persona")).toBe("fast");
    expect(router("guard")).toBe("fast");
    expect(router("judge")).toBe("fast");
  });
});

describe("gateway", () => {
  it("works with no keys using the practice model, at zero cost, and records the call", async () => {
    const { d, records } = deps({}, {});
    const r = await callAi(d, { purpose: "agent", request: req(() => ok("hello from rules")), runId: "r1", stepSeq: 3 });
    expect(r.content).toEqual([{ type: "text", text: "hello from rules" }]);
    expect(r.costKobo).toBe(0);
    expect(r.tier).toBe("strong");
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ provider: "practice", ok: true, runId: "r1", stepSeq: 3, tier: "strong" });
  });

  it("changing the tier model in settings changes the model used, with no code change", async () => {
    const p = fakeProvider("acme", () => ok("x"));
    const { d } = deps({ tiers: { strong: { main: "acme:big-1", backup: "acme:big-2" }, fast: { main: "practice:rules-v1", backup: "practice:rules-v1" } }, prices: { "acme:big-1": { in: 100, out: 200 }, "acme:big-2": { in: 100, out: 200 } } }, { acme: p });
    const r = await callAi(d, { purpose: "agent", request: req() });
    expect(r.model).toBe("acme:big-1");
    expect(p.calls).toEqual(["big-1"]);
  });

  it("retries once, then falls back to the backup model in the same tier", async () => {
    const p = fakeProvider("acme", (m) => (m === "big-1" ? "fail" : ok("from backup")));
    const { d, records } = deps({ tiers: { strong: { main: "acme:big-1", backup: "acme:big-2" }, fast: { main: "practice:rules-v1", backup: "practice:rules-v1" } }, prices: { "acme:big-1": { in: 1, out: 1 }, "acme:big-2": { in: 1, out: 1 } } }, { acme: p });
    const r = await callAi(d, { purpose: "agent", request: req() });
    expect(p.calls).toEqual(["big-1", "big-1", "big-2"]);
    expect(r.model).toBe("acme:big-2");
    expect(records.map((x) => x.ok)).toEqual([false, false, true]);
  });

  it("treats a timeout as a failure and falls back", async () => {
    const p = fakeProvider("acme", (m) => (m === "big-1" ? "hang" : ok("ok")));
    const { d, records } = deps({ timeoutMs: 30, tiers: { strong: { main: "acme:big-1", backup: "acme:big-2" }, fast: { main: "practice:rules-v1", backup: "practice:rules-v1" } }, prices: { "acme:big-1": { in: 1, out: 1 }, "acme:big-2": { in: 1, out: 1 } } }, { acme: p });
    await callAi(d, { purpose: "agent", request: req() });
    expect(records[0].error).toBe("timeout");
  });

  it("records cost in kobo from the admin price table", async () => {
    const p = fakeProvider("acme", () => ok("x"));
    const { d } = deps({ tiers: { strong: { main: "acme:m", backup: "acme:m" }, fast: { main: "acme:m", backup: "acme:m" } }, prices: { "acme:m": { in: 300_000, out: 1_500_000 } } }, { acme: p });
    const r = await callAi(d, { purpose: "judge", request: req() });
    // 1000 in * 300000/1e6 + 500 out * 1500000/1e6 = 300 + 750
    expect(r.costKobo).toBe(1050);
  });

  it("refuses paid calls when a spending cap is reached", async () => {
    const p = fakeProvider("acme", () => ok("x"));
    const paid = { tiers: { strong: { main: "acme:m", backup: "acme:m" }, fast: { main: "acme:m", backup: "acme:m" } }, prices: { "acme:m": { in: 1, out: 1 } } };
    const user = deps({ ...paid, userDailyCapKobo: 100 }, { acme: p }, { user: 100, global: 0 });
    await expect(callAi(user.d, { purpose: "agent", request: req(), userId: "u1" })).rejects.toMatchObject({ cap: "user_daily" });
    const all = deps({ ...paid, globalDailyCapKobo: 10 }, { acme: p }, { user: 0, global: 10 });
    await expect(callAi(all.d, { purpose: "agent", request: req() })).rejects.toBeInstanceOf(AiCapError);
    expect(p.calls).toHaveLength(0);
  });

  it("refuses a paid model that has no price set", async () => {
    const p = fakeProvider("acme", () => ok("x"));
    const { d } = deps({ tiers: { strong: { main: "acme:m", backup: "acme:m" }, fast: { main: "acme:m", backup: "acme:m" } } }, { acme: p });
    await expect(callAi(d, { purpose: "agent", request: req() })).rejects.toMatchObject({ cap: "no_price" });
  });

  it("throws AiUnavailableError when every model fails", async () => {
    const p = fakeProvider("acme", () => "fail");
    const { d } = deps({ tiers: { strong: { main: "acme:a", backup: "acme:b" }, fast: { main: "acme:a", backup: "acme:b" } }, prices: { "acme:a": { in: 1, out: 1 }, "acme:b": { in: 1, out: 1 } } }, { acme: p });
    await expect(callAi(d, { purpose: "agent", request: req() })).rejects.toBeInstanceOf(AiUnavailableError);
  });
});

describe("anthropic adapter mapping", () => {
  it("maps tool calls and results both ways", () => {
    const body = toAnthropicBody("m", {
      system: "rules", maxTokens: 50, tools: [{ name: "get_price_list", description: "d", inputSchema: { type: "object" } }],
      messages: [{ role: "assistant", content: [{ type: "tool_call", id: "t1", name: "get_price_list", input: {} }] }, { role: "user", content: [{ type: "tool_result", id: "t1", content: "ok" }] }],
    });
    expect(body.messages[0].content[0]).toEqual({ type: "tool_use", id: "t1", name: "get_price_list", input: {} });
    expect(body.messages[1].content[0]).toMatchObject({ type: "tool_result", tool_use_id: "t1" });
    const r = fromAnthropic({ content: [{ type: "tool_use", id: "x", name: "check_stock", input: { item: "a" } }], stop_reason: "tool_use", usage: { input_tokens: 5, output_tokens: 6 } });
    expect(r.stop).toBe("tool_use");
    expect(r.content[0]).toEqual({ type: "tool_call", id: "x", name: "check_stock", input: { item: "a" } });
  });
});
