import { z } from "zod";
import { getSession } from "@mafoh/identity/session";
import { hasBusinessPlan } from "@mafoh/billing/server";
import { AGENTS, AGENT_ORDER, type AgentKind } from "@mafoh/agents/catalogue";
import { getTemplate, saveAgentVersion } from "@mafoh/agents/server";
import { getFlag } from "@mafoh/admin/settings";
import { getBusiness } from "@mafoh/business/server";
import { latestAnswers } from "@mafoh/funnel/server";
import { ai, textOf } from "@mafoh/ai";
import { guard } from "@mafoh/harness/guard";
import { startRun, recordGuard } from "@mafoh/harness/service";

const Body = z.object({
  task: z.number().int().min(0).max(10).nullable(),
  agent: z.object({
    name: z.string().trim().min(1).max(16),
    goal: z.string().trim().min(10).max(300),
    instructions: z.string().max(4000),
    tools: z.array(z.string().max(40)).max(12),
    maxDisc: z.number().int().min(0).max(50),
    refundApproval: z.boolean(),
  }),
});

/** POST /api/agents/:kind/runs: save the agent (after the safety check) and run a task (spec 14.4, run lifecycle). */
export async function POST(req: Request, ctx: { params: Promise<{ kind: string }> }) {
  const { kind: k } = await ctx.params;
  if (!AGENT_ORDER.includes(k as AgentKind)) return Response.json({ error: "Unknown agent." }, { status: 404 });
  const kind = k as AgentKind;
  const s = await getSession();
  if (!s) return Response.json({ error: "Please log in." }, { status: 401 });
  if (!(await hasBusinessPlan(s.uid))) return Response.json({ error: "The agent builder is in the Business plan." }, { status: 403 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Check the agent's details." }, { status: 400 });
  const a = p.data.agent;
  const tmpl = AGENTS[kind];
  const view = await getTemplate(kind);
  if (!view.published || !(await getFlag(`agent.${kind}`))) return Response.json({ error: "This agent is not available yet." }, { status: 403 });
  if (p.data.task != null && p.data.task >= view.tasks.length) return Response.json({ error: "Unknown task." }, { status: 400 });

  // Safety check on the learner's instructions before the agent is saved.
  const v = await guard("instructions", a.instructions, async (r) => textOf(await ai.call({ purpose: "guard", request: r, userId: s.uid, agentKind: kind })));
  await recordGuard(s.uid, "instructions", a.instructions, v);
  if (v.verdict === "block") return Response.json({ error: v.reason ?? "These instructions are not allowed.", blocked: true }, { status: 422 });

  // Only the template's tools can be switched on (allow-list).
  const tools = a.tools.filter((t) => tmpl.tools.includes(t));
  const saved = await saveAgentVersion(s.uid, kind, { name: a.name, goal: a.goal, instructions: a.instructions, tools, rules: { maxDisc: a.maxDisc, refundApproval: a.refundApproval } });
  const business = async () => ({ bizName: (await getBusiness(s.uid))?.name ?? "Your business", answers: (await latestAnswers(s.uid)) ?? {} });
  try {
    const r = await startRun({
      userId: s.uid, kind, agentVersionId: saved.versionId, task: p.data.task, business,
      agent: { name: a.name, goal: a.goal, instr: a.instructions, tools: Object.fromEntries(tools.map((t) => [t, true])), maxDisc: a.maxDisc, refundApproval: a.refundApproval, gtask: p.data.task },
    });
    const o = r.outcome;
    return Response.json({
      runId: r.runId, mode: o.mode, fallbackReason: o.fallbackReason, stop: o.stop, stopText: o.stopText,
      score: o.score, summary: o.summary, waitMs: Math.max(0, r.slot.startMs - Date.now()), durationMs: r.durationMs,
      work: o.work, workPlayN: (o.work as { playN?: number }).playN ?? null,
      results: o.results, resultsPlayN: o.results.playN ?? null,
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "The run failed. Try again." }, { status: 500 });
  }
}
