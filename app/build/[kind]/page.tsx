import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, Logo } from "@mafoh/ui";
import { AGENT_ORDER, type AgentKind } from "@mafoh/agents/catalogue";
import { getSession } from "@mafoh/identity/session";
import { hasBusinessPlan } from "@mafoh/billing/server";
import { getBusiness } from "@mafoh/business/server";
import { getTemplate } from "@mafoh/agents/server";
import { getFlag } from "@mafoh/admin/settings";
import { Builder } from "./builder";

async function BuildInner({ params }: { params: Promise<{ kind: string }> }) {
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
        <Link className="btn btn-primary btn-block" href={s ? "/levels" : "/login"}>{s ? "See the levels and prices" : "Log in"}</Link>
        <div className="spacer" />
      </div>
    );
  }
  const biz = await getBusiness(s.uid);
  const tmpl = await getTemplate(kind as AgentKind);
  if (!tmpl.published || !(await getFlag(`agent.${kind}`))) {
    return <div className="ob"><div className="row between"><Logo /></div><div className="spacer" /><h1 style={{ fontSize: 28 }}>This agent is coming soon</h1><p className="soft">It is not available yet. Try another agent for now.</p><Link className="btn btn-primary btn-block" href="/sims">My agents</Link><div className="spacer" /></div>;
  }
  return <Builder kind={kind as AgentKind} tmpl={tmpl} bizName={biz?.name ?? "Your business"} bizType={biz?.type ?? 7} />;
}

export default function BuildPage(props: { params: Promise<{ kind: string }> }) {
  return (
    <Suspense fallback={<div className="ob wide"><div className="skel" style={{ height: 420, marginTop: 60 }} /></div>}>
      <BuildInner {...props} />
    </Suspense>
  );
}