import Link from "next/link";
import { Suspense } from "react";
import { Icon, Spot } from "@mafoh/ui";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { AGENTS, AGENT_ORDER } from "@mafoh/agents/catalogue";
import { listApprovals } from "@mafoh/harness/service";
import { learnerSummary } from "../lib/learner";
import { Rail, PageHint } from "../components/parts";

async function Inner() {
  const s = await learnerSummary();
  const pending = (await listApprovals(s.uid)).filter((a) => a.status === "pending").length;
  const last = new Map<string, number>();
  s.runs.forEach((r) => { if (!last.has(r.kind)) last.set(r.kind, Math.round(r.score ?? 0)); });
  return (
    <Shell active="labs" rail={<Rail s={s} />}>
      <PageHint s={s} route="sims" />
      <h1 style={{ fontSize: 28 }}>Your agents and simulators</h1>
      <p className="soft">Build AI agents for every part of {s.biz?.name ?? "your business"} and put them to work.</p>
      <Link className="card row between nowrap" href="/phone" style={{ textDecoration: "none" }}>
        <span className="row nowrap"><Spot name="Customers" small /><span className="stack" style={{ gap: 0 }}><strong>Your phone</strong><span className="soft small">Open the apps and see everything your agents did</span></span></span>
        <span className="chip lilac">Open</span>
      </Link>
      <Link className="card row between nowrap" href="/approvals" style={{ textDecoration: "none" }}>
        <span className="row nowrap"><Icon name="check" size={22} /><span className="stack" style={{ gap: 0 }}><strong>Needs your approval</strong><span className="soft small">Refunds, reorders and anything your agents must not do alone</span></span></span>
        <span className="chip sun">{pending}</span>
      </Link>
      <Link className="card row between nowrap" href="/data" style={{ textDecoration: "none" }}>
        <span className="row nowrap"><Spot name="BizMap" small /><span className="stack" style={{ gap: 0 }}><strong>Your business data</strong><span className="soft small">Prices, products, customers and rules your agents work with</span></span></span>
        <span className="chip lilac">Edit</span>
      </Link>
      <div className="stack" style={{ gap: 12 }}>
        {AGENT_ORDER.map((k) => {
          const a = AGENTS[k], mine = s.agents.find((x) => x.kind === k), score = last.get(k);
          return (
            <div key={k} className="card stack" style={{ gap: 10 }}>
              <div className="row nowrap">
                <Spot name={a.ic} small />
                <div className="stack" style={{ gap: 0, minWidth: 0 }}><strong style={{ fontSize: 17 }}>{mine?.name ? `${mine.name} · ` : ""}{a.title}</strong><span className="soft small">{a.card}</span></div>
              </div>
              <div className="row">
                {mine?.live ? <span className="chip mint"><Icon name="check" /> Switched on</span> : mine ? <span className="chip lilac">Built</span> : <span className="chip line">Not built</span>}
                {score != null && <span className="chip mint">Last run: {score} of 100</span>}
              </div>
              <div className="row">
                {s.paid ? <Link className="btn btn-primary btn-sm" href={`/build/${k}`}>{mine ? "Open my agent" : "Build the agent"}</Link> : <Link className="btn btn-secondary btn-sm" href="/pay"><Icon name="lock" /> Unlock</Link>}
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
}

export default function Sims() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
