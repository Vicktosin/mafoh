"use client";
import Link from "next/link";
import { Foh, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { opportunities } from "@mafoh/funnel/map";
import { SOON } from "@mafoh/funnel/content";
import { AGENTS } from "@mafoh/agents/catalogue";
import { bizNameOf, useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";

export default function Board() {
  const { s, ready } = useFunnel();
  if (!ready) return <div className="ob wide"><div className="skel" style={{ height: 420, marginTop: 60 }} /></div>;
  const O = opportunities(s.answers);
  return (
    <div className="ob wide">
      <div className="row between"><Logo /><BackLink href="/map" label="My map" /></div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="over coral">Your opportunities</span>
        <h1 style={{ fontSize: 30 }}>Where AI can help {bizNameOf(s)} first</h1>
        <p className="soft">Ranked by how much it could help and how easy it is to start.</p>
      </div>
      <Link className="card deep row nowrap" href="/imagine" style={{ textDecoration: "none", gap: 14 }} onClick={() => track("imagine_started", {})}>
        <Foh mood="cheering" size={64} />
        <span className="stack" style={{ gap: 4 }}>
          <strong style={{ fontSize: 18 }}>See it working in your business</strong>
          <span className="soft">Imagine your own AI agent doing all of this. Name it, and watch a simulated week. Free.</span>
          <span className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }}>Imagine my agent</span>
        </span>
      </Link>
      <div className="stack" style={{ gap: 12 }}>
        {O.map((o, i) => (
          <div key={o.id} className={`opp ${i === 0 ? "top" : ""}`}>
            <div className="row between nowrap" style={{ alignItems: "flex-start" }}>
              <span className={`over ${i === 0 ? "coral" : ""}`}>{i === 0 ? "Top opportunity" : `Opportunity ${i + 1}`}</span>
              <span className="chip lilac">In your free preview</span>
            </div>
            <h3 style={{ fontSize: 20 }}>{o.title}</h3>
            <div className="row">
              <span className="chip mint">Impact: {o.impact}</span>
              <span className="chip sun">Effort: {o.effort}</span>
              <span className="soft small">Done by: {AGENTS[o.id].title.toLowerCase()}</span>
            </div>
          </div>
        ))}
      </div>
      <span className="over">Coming to Mafoh</span>
      <div className="stack" style={{ gap: 8 }}>
        {SOON.map((x) => <div key={x} className="opp soon"><span className="soft" style={{ fontWeight: 600 }}>{x}</span></div>)}
      </div>
    </div>
  );
}
