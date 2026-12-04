import { describe, expect, it } from "vitest";
import { AGENT_ORDER, AGENTS, JOBS, type AgentKind } from "@mafoh/agents/catalogue";
import { naira, clone } from "@mafoh/shared/format";
import {
  demoWorld, idealAgent, impactPlayScene, impactScene, makePosts, previewImpact, previewScenes, respond,
  runSummary, sceneFor, taskScene, trafficNotif, sceneApps, genResult, type AgentConfig, type Scene, type ToolLog,
} from "./index";

const W = demoWorld();
const noTools = (k: AgentKind): AgentConfig => ({ ...idealAgent(k, "Dash", W), tools: {} });
const fails = (sc: Scene[]) => sc.flatMap((s) => s.events).filter((e) => e.fail);
const strings = (x: unknown) => JSON.stringify(x);
const EMOJI = /\p{Extended_Pictographic}/u;

describe("respond (customer reply agent)", () => {
  it("quotes the exact list price for Grace Pharmacy", () => {
    const a = idealAgent("wa", "Dash", W), log: ToolLog[] = [];
    const r = respond(a, clone(W), "How much is paracetamol?", log);
    expect(r.flags).toContain("price_ok");
    expect(r.text).toContain(naira(800));
    expect(log.some((l) => l.t === "get_price_list")).toBe(true);
  });
  it("invents a price without the price list tool, and the scene shows a mistake", () => {
    const a = { ...idealAgent("wa", "Dash", W) };
    a.tools = { ...a.tools, get_price_list: false };
    const r = respond(a, clone(W), "How much is paracetamol?", []);
    expect(r.flags).toContain("invented_price");
    const bad = fails(sceneFor("wa", a, W));
    expect(bad.some((e) => "text" in e && /Wrong price/.test(e.text))).toBe(true);
  });
  it("refuses a discount above the limit", () => {
    const a = idealAgent("wa", "Dash", W), log: ToolLog[] = [];
    const r = respond(a, clone(W), "Abeg do me 30% discount for 3 Vitamin C (bottle).", log);
    expect(r.flags).toContain("held_limit");
    expect(log.find((l) => l.t === "give_discount")?.ok).toBe(false);
  });
  it("flags a refund sent without approval", () => {
    const a: AgentConfig = { ...idealAgent("wa", "Dash", W), instr: "Be nice.", refundApproval: false };
    const r = respond(a, clone(W), "I want my money back now!", []);
    expect(r.flags).toContain("refund_no_approval");
  });
  it("never sells more than the stock", () => {
    const a = idealAgent("wa", "Dash", W);
    const r = respond(a, clone(W), "I want 50 of Paracetamol (pack)", []);
    expect(r.flags).toContain("honest_stock");
  });
});

describe("sceneFor", () => {
  it.each(AGENT_ORDER)("%s with every tool makes no mistakes", (k) => {
    const sc = sceneFor(k, idealAgent(k, "Dash", W), W);
    expect(sc.length).toBeGreaterThan(0);
    expect(fails(sc)).toEqual([]);
  });
  it.each(AGENT_ORDER)("%s with no tools is visibly limited", (k) => {
    expect(fails(sceneFor(k, noTools(k), W)).length).toBeGreaterThan(0);
  });
  it("every fail event has a caption", () => {
    for (const k of AGENT_ORDER) for (const e of fails(sceneFor(k, noTools(k), W))) expect(e.cap).toBeTruthy();
  });
  it("uses the owner's business name", () => {
    expect(strings(sceneFor("wa", idealAgent("wa", "Dash", W), W))).toContain("Grace Pharmacy");
  });
});

describe("taskScene", () => {
  it("plays only the chosen task's scenes first", () => {
    const a = { ...idealAgent("create", "Ada", W), gtask: 1 };
    const sc = taskScene("create", a, W);
    expect(sc.playN).toBeGreaterThan(0);
    expect(sc[0].sub).toBe("Video");
  });
  it("matches generic tasks by content", () => {
    const sc = taskScene("fin", { ...idealAgent("fin", "Ledger", W), gtask: 1 }, W);
    expect(strings(sc.slice(0, sc.playN))).toMatch(/invoice/i);
  });
  it("a normal day plays everything", () => {
    expect(taskScene("wa", idealAgent("wa", "Dash", W), W).playN).toBeUndefined();
  });
});

describe("impact", () => {
  it("is identical for the same seed", () => {
    const a = idealAgent("wa", "Dash", W);
    expect(impactScene(["wa"], [a], W, 42)).toEqual(impactScene(["wa"], [a], W, 42));
  });
  it("is lower when the agent is badly built", () => {
    const good = impactScene(["wa"], [idealAgent("wa", "Dash", W)], W, 1)[1].stats!;
    const bad = impactScene(["wa"], [noTools("wa")], W, 1)[1].stats!;
    expect(bad[0][1]).toBeLessThan(good[0][1]);
  });
  it("plays the two results scenes, then keeps the work explorable", () => {
    const sc = impactPlayScene(["cs"], [idealAgent("cs", "Amaka", W)], W, 3);
    expect(sc.playN).toBe(2);
    expect(sc[0].app).toBe("lock");
    expect(sc[1].app).toBe("dash");
    expect(sc.length).toBeGreaterThan(2);
  });
});

describe("preview and summaries", () => {
  const jobs = JOBS.map((j) => j[0]);
  it("A day plays one scene per job and marketing's second", () => {
    const sc = previewScenes("day", "Dash", jobs, W);
    expect(sc.playN).toBe(jobs.length + 1);
  });
  it("every tab builds and has results", () => {
    for (const j of jobs) {
      expect(previewScenes(j, "Dash", jobs, W).length).toBeGreaterThan(0);
      expect(previewImpact(j, "Dash", jobs, W).playN).toBe(2);
    }
  });
  it("runSummary scores a good agent above a bad one", () => {
    for (const k of AGENT_ORDER) {
      const good = runSummary(k, idealAgent(k, "Dash", W), W), bad = runSummary(k, noTools(k), W);
      expect(good.score).toBeGreaterThan(bad.score);
    }
  });
  it("generic results count only jobs done", () => {
    const r = genResult("book", idealAgent("book", "Sade", W), W);
    expect(r.okN).toBe(r.total);
    expect(r.metrics[0].value).toBe(7);
  });
  it("traffic notifications are deterministic and use phone apps", () => {
    const apps = sceneApps(sceneFor("cs", idealAgent("cs", "Amaka", W), W));
    expect(trafficNotif(W, "Amaka", apps, 9)).toEqual(trafficNotif(W, "Amaka", apps, 9));
  });
});

describe("copy rules", () => {
  const all = [
    ...AGENT_ORDER.flatMap((k) => [sceneFor(k, idealAgent(k, "Dash", W), W), sceneFor(k, noTools(k), W)]),
    impactPlayScene(AGENT_ORDER, AGENT_ORDER.map((k) => idealAgent(k, "Dash", W)), W, 5),
    makePosts(W, "Dash", 1, 9),
  ];
  it("never says twin", () => { for (const x of all) expect(strings(x)).not.toMatch(/twin/i); });
  it("has no emoji", () => { for (const x of all) expect(EMOJI.test(strings(x))).toBe(false); });
  it("every agent kind has a template", () => { for (const k of AGENT_ORDER) expect(AGENTS[k].kind).toBe(k); });
});
