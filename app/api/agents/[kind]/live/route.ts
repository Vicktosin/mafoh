import { z } from "zod";
import { getSession } from "@mafoh/identity/session";
import { hasBusinessPlan } from "@mafoh/billing/server";
import { AGENT_ORDER, type AgentKind } from "@mafoh/agents/catalogue";
import { setLive } from "@mafoh/agents/server";

/** POST /api/agents/:kind/live { on }: switch an agent on or off in the simulation (spec 14.4). */
export async function POST(req: Request, ctx: { params: Promise<{ kind: string }> }) {
  const { kind } = await ctx.params;
  if (!AGENT_ORDER.includes(kind as AgentKind)) return Response.json({ error: "Unknown agent." }, { status: 404 });
  const s = await getSession();
  if (!s) return Response.json({ error: "Please log in." }, { status: 401 });
  if (!(await hasBusinessPlan(s.uid))) return Response.json({ error: "The agent builder is in the Business plan." }, { status: 403 });
  const p = z.object({ on: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  await setLive(s.uid, kind as AgentKind, p.data.on);
  return Response.json({ ok: true });
}
