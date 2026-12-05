import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, Logo } from "@mafoh/ui";
import { AGENT_ORDER, type AgentKind } from "@mafoh/agents/catalogue";
import { getSession } from "@mafoh/identity/session";
import { hasBusinessPlan } from "@mafoh/billing/server";
import { getBusiness } from "@mafoh/business/server";
import { Builder } from "./builder";

export default async function BuildPage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (!AGENT_ORDER.includes(kind as AgentKind)) notFound();
  const s = await getSession();
  const paid = s ? await hasBusinessPlan(s.uid) : false;
  if (!s || !paid) {
    return (
      <div className="ob">
        <div className="row between"><Logo /></div>
        <div className="spacer" />
        <Icon name="lock" size={30} />
        <h1 style={{ fontSize: 28 }}>The agent builder is in the Business plan</h1>
        <p className="soft">You saw the preview. Unlock the plan to build your agents and put them to work on your business.</p>
        <Link className="btn btn-primary btn-block" href={s ? "/pay" : "/login"}>{s ? "See the Business plan" : "Log in"}</Link>
        <div className="spacer" />
      </div>
    );
  }
  const biz = await getBusiness(s.uid);
  return <Builder kind={kind as AgentKind} bizName={biz?.name ?? "Your business"} bizType={biz?.type ?? 7} />;
}
