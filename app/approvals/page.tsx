import { Suspense } from "react";
import { Spot } from "@mafoh/ui";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { AGENTS, type AgentKind } from "@mafoh/agents/catalogue";
import { listApprovals } from "@mafoh/harness/service";
import { learnerSummary } from "../lib/learner";
import { Rail } from "../components/parts";
import { Decide } from "./decide";

async function Inner() {
  const s = await learnerSummary();
  const list = await listApprovals(s.uid);
  return (
    <Shell active="labs" rail={<Rail s={s} />}>
      <h1 style={{ fontSize: 28 }}>Needs your approval</h1>
      <p className="soft">Your agents never do these on their own. They wait for you.</p>
      {list.length ? (
        <div className="stack" style={{ gap: 10 }}>
          {list.map((a) => {
            const t = AGENTS[a.agentKind as AgentKind];
            const name = s.agents.find((x) => x.kind === a.agentKind)?.name ?? t?.defaultName ?? "Your agent";
            return (
              <div key={a.id} className="card stack" style={{ gap: 8 }}>
                <div className="row between nowrap">
                  <span className="row nowrap"><Spot name={t?.ic ?? "Customers"} small /><span className="stack" style={{ gap: 0 }}><strong>{a.title}</strong><span className="soft small">{a.detail} · from {name}</span></span></span>
                  {a.status !== "pending" && <span className={`chip ${a.status === "approved" ? "mint" : "line"}`}>{a.status === "approved" ? "Approved" : "Declined"}</span>}
                </div>
                {a.status === "pending" && <Decide id={a.id} />}
              </div>
            );
          })}
        </div>
      ) : <p className="soft">Nothing yet. When your agents are switched on, anything that needs you shows up here.</p>}
    </Shell>
  );
}

export default function Approvals() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
