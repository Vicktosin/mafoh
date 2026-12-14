"use client";
import Link from "next/link";
import { Foh, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { opportunities } from "@mafoh/funnel/map";
import { SOON } from "@mafoh/funnel/content";
import { AGENTS } from "@mafoh/agents/catalogue";
import { bizNameOf, useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { payInfoAction } from "../actions/pay";

export default function Board() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  const [paid, setPaid] = useState(false);
  useEffect(() => { payInfoAction().then((i) => setPaid(i.paid || i.owned.includes("BL3"))).catch(() => {}); }, []);
  if (!ready) return <div className="ob wide"><div className="skel" style={{ height: 420, marginTop: 60 }} /></div>;
  const O = opportunities(s.answers);
  // The top opportunity is recommended, but the owner may pick any agent. The pick is the agent they imagine and watch.
  const picked = O.find((o) => o.id === s.pickedKind) ?? O[0];
  const pick = (id: typeof picked.id) => { set({ pickedKind: id }); track("opportunity_clicked", { kind: id }); };
  const imagine = () => {
    const job = AGENTS[picked.id].job;
    set((c) => ({ pickedKind: picked.id, agentJobs: [job, ...c.agentJobs.filter((j) => j !== job)] }));
    track("imagine_started", { kind: picked.id });
    router.push("/imagine");
  };
  return (
    <div className="ob wide">
      <div className="row between"><Logo /><BackLink href="/map" label="My map" /></div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="over coral">Your opportunities</span>
        <h1 style={{ fontSize: 30 }}>Where AI can help {bizNameOf(s)} first</h1>
        <p className="soft">Ranked by how much it could help and how easy it is to start.</p>
      </div>
      {!paid && <p className="soft" style={{ fontSize: 16, marginTop: -6 }}>We recommend the top one for you, but you choose. <strong>Tap the agent you want</strong>, then watch it work in {bizNameOf(s)}.</p>}
      <div className="stack" style={{ gap: 12 }}>
        {O.map((o, i) => (
          <div key={o.id} className={`opp${!paid ? " pickable" : ""}${!paid && o.id === picked.id ? " picked" : ""}${paid && i === 0 ? " top" : ""}`}
            role={paid ? undefined : "button"} tabIndex={paid ? undefined : 0} aria-pressed={paid ? undefined : o.id === picked.id}
            onClick={paid ? undefined : () => pick(o.id)} onKeyDown={paid ? undefined : (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(o.id); } }}>
            <div className="row between nowrap" style={{ alignItems: "flex-start" }}>
              <span className={`over ${i === 0 ? "coral" : ""}`}>{i === 0 ? "Top opportunity" : `Opportunity ${i + 1}`}</span>
              {paid ? <span className="chip mint">In your plan</span> : o.id === picked.id ? <span className="chip coral">Your pick</span> : i === 0 ? <span className="chip lilac">Recommended</span> : <span className="pick-ring" aria-hidden="true" />}
            </div>
            <h3 style={{ fontSize: 20 }}>{o.title}</h3>
            <div className="row">
              <span className="chip mint">Impact: {o.impact}</span>
              <span className="chip sun">Effort: {o.effort}</span>
              <span className="soft small">Done by: {AGENTS[o.id].title.toLowerCase()}</span>
              {!paid && i === 0 && o.id === picked.id && <span className="chip lilac">Recommended</span>}
            </div>
            {paid && <Link className="btn btn-primary" style={{ alignSelf: "flex-start" }} href={`/build/${o.id}`} onClick={() => track("opportunity_clicked", { kind: o.id })}>Build this agent</Link>}
          </div>
        ))}
      </div>
      {!paid && (
        <div className="opp-go">
          <Foh mood="cheering" size={44} />
          <button className="btn btn-primary" style={{ flex: 1, minWidth: 0 }} onClick={imagine}>Watch my {AGENTS[picked.id].short.toLowerCase()} agent work ›</button>
        </div>
      )}
      <span className="over">Coming to Mafoh</span>
      <div className="stack" style={{ gap: 8 }}>
        {SOON.map((x) => <div key={x} className="opp soon"><span className="soft" style={{ fontWeight: 600 }}>{x}</span></div>)}
      </div>
    </div>
  );
}
