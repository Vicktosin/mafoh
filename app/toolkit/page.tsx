import Link from "next/link";
import { Suspense } from "react";
import { Icon, Spot } from "@mafoh/ui";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { AGENTS, AGENT_ORDER } from "@mafoh/agents/catalogue";
import { toolkit } from "@mafoh/engagement/server";
import { learnerSummary } from "../lib/learner";
import { Rail } from "../components/parts";

async function Inner() {
  const s = await learnerSummary();
  const items = await toolkit(s.uid);
  const built = new Set(s.agents.map((a) => a.kind));
  const certs = s.levels.filter((l) => l.passed);
  return (
    <Shell active="toolkit" rail={<Rail s={s} />}>
      <h1 style={{ fontSize: 28 }}>Your Toolkit</h1>
      <p className="soft">The prompts, agents and certificates you&apos;ve earned. Take them back to your business every day.</p>
      <h2 style={{ fontSize: 19 }}>Ready to use</h2>
      <div className="stack" style={{ gap: 10 }}>
        {AGENT_ORDER.map((k) => {
          const a = AGENTS[k], has = built.has(k);
          return (
            <div key={k} className="card row between nowrap" style={{ padding: 16, ...(has ? {} : { opacity: 0.65 }) }}>
              <span className="row nowrap"><Spot name={a.ic} small /><span className="stack" style={{ gap: 0 }}><strong>Your {a.title.toLowerCase()}</strong><span className="soft small">{has ? "Instructions, tools and rules you built" : `Build the ${a.title.toLowerCase()} to earn it`}</span></span></span>
              {has ? <Link className="btn btn-ghost btn-sm" href={`/build/${k}`}>Open</Link> : <Icon name="lock" size={20} />}
            </div>
          );
        })}
        {items.some((i) => i.kind === "prompts") && (
          <div className="card row nowrap" style={{ padding: 16 }}><Spot name="Basics" small /><span className="stack" style={{ gap: 0 }}><strong>My best prompts</strong><span className="soft small">Saved from your prompt labs</span></span></div>
        )}
      </div>
      <h2 style={{ fontSize: 19 }}>Certificates</h2>
      {certs.length ? (
        <div className="stack" style={{ gap: 10 }}>
          {certs.map((l) => (
            <Link key={l.code} className="card row between nowrap" href={`/cert/${l.code}`} style={{ textDecoration: "none", padding: 16 }}>
              <span className="stack" style={{ gap: 0 }}><strong>{l.cert}</strong><span className="soft small">Level {l.n}</span></span><span className="chip mint">View</span>
            </Link>
          ))}
        </div>
      ) : <p className="soft">Pass a level challenge to earn your first certificate.</p>}
    </Shell>
  );
}

export default function Toolkit() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
