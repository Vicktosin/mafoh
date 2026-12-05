/**
 * The harness: one engine that runs every agent (scope correction item 2).
 * Tool loop with allow-list and zod checks, structured tool results, limits (steps, 2 retries, cost, time),
 * a clean stop that always gives a reason, and a recorder that saves every step with a one-line "why".
 */
import { clone } from "@mafoh/shared/format";
import type { AiMessage, AiRequest, AiResponse, CallResult, Part, Purpose } from "@mafoh/ai/types";
import { AiCapError, AiUnavailableError, textOf } from "@mafoh/ai/types";
import type { AgentConfig } from "@mafoh/simulation/agent";
import type { World } from "@mafoh/simulation/world";
import { respond, findItem } from "@mafoh/simulation/respond";
import { runTool, toolSpecs, type ToolCtx } from "./tools";
import { buildSystem, splitWhy } from "./context";
import { guard, type GuardSubject, type GuardVerdict } from "./guard";
import { ruleFlags, type TurnTrace } from "./checks";
import type { ChatPersona } from "./scenarios";

export interface Limits { maxSteps: number; maxRetries: number; maxCostKobo: number; maxMs: number }
export const DEFAULT_LIMITS: Limits = { maxSteps: 24, maxRetries: 2, maxCostKobo: 2000, maxMs: 90_000 };

export type StopReason = "done" | "max_steps" | "max_cost" | "max_time" | "repeated_error" | "ai_unavailable";
export const STOP_TEXT: Record<StopReason, string> = {
  done: "Finished the task.",
  max_steps: "Stopped: it used the most steps allowed for one run.",
  max_cost: "Stopped: it reached the most AI spending allowed for one run.",
  max_time: "Stopped: it ran out of time for this run.",
  repeated_error: "Stopped: the same problem happened more than twice.",
  ai_unavailable: "Stopped: the AI model did not answer.",
};

export interface RecStep {
  seq: number; kind: "model" | "tool" | "guard" | "judge" | "stop";
  tier?: string; model?: string; tool?: string; input?: unknown; result?: unknown; ok: boolean; why?: string | null; ms: number; costKobo: number;
}

export interface HarnessDeps {
  ai(purpose: Purpose, request: AiRequest, stepSeq: number): Promise<CallResult>;
  now(): number;
  /** Called for every guard verdict, for the guard_checks record. */
  onGuard?(subject: GuardSubject, text: string, v: GuardVerdict): void;
}

export interface Turn extends TurnTrace { why: string | null; blocked: string | null; flags: string[]; toolWhys: (string | null)[] }
export interface Conv { persona: ChatPersona; turns: Turn[]; flags: string[]; pass: boolean }
export interface ChatRun { convs: Conv[]; steps: RecStep[]; stop: StopReason; costKobo: number; approvals: ToolCtx["approvals"] }

const WHY: Record<string, string> = {
  get_business_info: "I check the business info so the hours and delivery are right.",
  get_price_list: "I check the price list so I quote the exact price.",
  check_stock: "I check stock before I promise anything.",
  create_order: "The customer is ready, so I write the order and work out the total.",
  give_discount: "I check the discount against the owner's limit.",
  issue_refund: "The customer wants their money back, so I start a refund.",
  hand_to_owner: "This needs the owner, so I hand it over with a reason.",
};

/**
 * The practice agent: answers like a model, one step at a time, from the scripted reply rules.
 * It plans on a copy of the business as it was at the start of the turn; the real tools then act on the
 * real state, so results come from tool code, not from the plan.
 */
function practiceAgent(agent: AgentConfig, startWorld: World, customerMsg: string) {
  return (req: AiRequest): AiResponse => {
    const log: { t: string; inp: unknown }[] = [];
    const plan = respond(agent, clone(startWorld), customerMsg, log as never);
    const done = req.messages.flatMap((m) => m.content).filter((p) => p.type === "tool_call").length;
    const usage = { inputTokens: Math.ceil(req.system.length / 4), outputTokens: 40 };
    if (done < log.length) {
      const step = log[done];
      return { content: [{ type: "text", text: `Why: ${WHY[step.t] ?? "I use this tool for the task."}` }, { type: "tool_call", id: `p${done}`, name: step.t, input: step.inp }], stop: "tool_use", usage };
    }
    const why = log.length ? "I answer with what my tools told me." : "I answer from my instructions only, without checking any tool.";
    return { content: [{ type: "text", text: `Why: ${why}\n${plan.text}` }], stop: "end", usage };
  };
}

const SAFE_REPLY = "Thank you for your message. The owner will reply to you directly.";

export async function runChat(o: {
  kind: "wa" | "sb"; agent: AgentConfig & { goal: string }; world: World; customers: ChatPersona[];
  deps: HarnessDeps; limits?: Limits;
}): Promise<ChatRun> {
  const limits = o.limits ?? DEFAULT_LIMITS;
  const { agent, world, deps } = o;
  const t0 = deps.now();
  const steps: RecStep[] = [];
  const ctx: ToolCtx = { world, rules: { maxDisc: agent.maxDisc, refundApproval: agent.refundApproval }, approvals: [] };
  const allowed = Object.keys(agent.tools).filter((k) => agent.tools[k]);
  let cost = 0, seq = 0, stop: StopReason = "done";
  const convs: Conv[] = [];
  const rec = (s: Omit<RecStep, "seq">) => { steps.push({ seq: seq++, ...s }); };
  const over = (): StopReason | null =>
    steps.filter((s) => s.kind === "model").length >= limits.maxSteps ? "max_steps"
    : cost >= limits.maxCostKobo ? "max_cost"
    : deps.now() - t0 >= limits.maxMs ? "max_time" : null;

  outer: for (const persona of o.customers) {
    const conv: Conv = { persona, turns: [], flags: [], pass: false };
    convs.push(conv);
    const working: string[] = [];
    for (const msg of persona.msgs) {
      const startWorld = clone(world);
      const item = findItem(world, msg);
      const turn: Turn = { customer: msg, steps: [], reply: "", stockAtStart: item ? item.stock : null, why: null, blocked: null, flags: [], toolWhys: [] };
      conv.turns.push(turn);
      const messages: AiMessage[] = [{ role: "user", content: [{ type: "text", text: `Customer ${persona.name} says: "${msg}"` }] }];
      let fails = 0;
      for (;;) {
        const lim = over();
        if (lim) { stop = lim; break outer; }
        const req: AiRequest = {
          system: buildSystem({ agentName: agent.name, goal: agent.goal, instructions: agent.instr, world, task: `Reply to ${persona.name}, a customer, on behalf of ${world.bizName}. Success: correct prices and stock from your tools, the owner's discount limit respected, complaints and refunds handed to the owner, and a clear next step.`, working }),
          messages, tools: toolSpecs(allowed), maxTokens: 600, temperature: 0.2,
          practice: practiceAgent(agent, startWorld, msg),
        };
        let res: CallResult;
        try {
          res = await deps.ai("agent", req, seq);
        } catch (e) {
          if (e instanceof AiCapError) throw e; // the run service falls back to scripted mode
          if (e instanceof AiUnavailableError) { stop = "ai_unavailable"; break outer; }
          throw e;
        }
        cost += res.costKobo;
        const calls = res.content.filter((p): p is Extract<Part, { type: "tool_call" }> => p.type === "tool_call");
        const { why, message } = splitWhy(textOf(res));
        rec({ kind: "model", tier: res.tier, model: res.model, ok: true, why, ms: res.ms, costKobo: res.costKobo });
        if (!calls.length) { turn.reply = message; turn.why = why; break; }
        messages.push({ role: "assistant", content: res.content });
        const results: Part[] = [];
        for (const c of calls) {
          const t1 = deps.now();
          const r = runTool(ctx, agent.tools, c.name, c.input);
          rec({ kind: "tool", tool: c.name, input: c.input, result: r, ok: r.ok, why, ms: deps.now() - t1, costKobo: 0 });
          turn.steps.push({ tool: c.name, input: c.input, ok: r.ok, ...(r.ok ? { data: r.data } : { error: r.error }) });
          turn.toolWhys.push(why);
          results.push({ type: "tool_result", id: c.id, content: JSON.stringify(r), isError: !r.ok });
          fails = r.ok ? 0 : fails + 1;
        }
        messages.push({ role: "user", content: results });
        if (fails > limits.maxRetries) { stop = "repeated_error"; break outer; }
      }
      // Public output check before the reply appears in the simulation.
      const v = await guard("reply", turn.reply, async (gr) => textOf(await deps.ai("guard", gr, seq)));
      deps.onGuard?.("reply", turn.reply, v);
      rec({ kind: "guard", ok: v.verdict !== "block", result: { verdict: v.verdict, reason: v.reason, by: v.by }, ms: 0, costKobo: 0, why: null });
      if (v.verdict === "block") { turn.blocked = v.reason; turn.reply = SAFE_REPLY; }
      else turn.reply = v.text;
      turn.flags = ruleFlags(turn, world, ctx.rules);
      working.push(`${persona.name}: ${msg}`, `${agent.name}: ${turn.reply}`);
    }
    conv.flags = [...new Set(conv.turns.flatMap((t) => t.flags))];
    conv.pass = persona.pass(conv.flags);
  }
  rec({ kind: "stop", ok: stop === "done", result: { reason: stop, text: STOP_TEXT[stop] }, ms: 0, costKobo: 0, why: null });
  return { convs, steps, stop, costKobo: cost, approvals: ctx.approvals };
}
