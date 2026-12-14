"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { careerOpportunities } from "@mafoh/career/map";
import { CAREER_AGENTS } from "@mafoh/career/agents";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";

/** Agents for this person's work, ranked. They pick the one to watch; the top one is only a recommendation. */
export default function CareerAgents() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  useEffect(() => { if (ready && s.career.role == null) router.replace("/career"); }, [ready, s.career.role, router]);
  if (!ready || s.career.role == null) return <div className="ob wide"><div className="skel" style={{ height: 420, marginTop: 60 }} /></div>;
  const O = careerOpportunities(s.career);
  const picked = O.find((o) => o.id === s.careerPick) ?? O[0];
  const pick = (id: typeof picked.id) => { set({ careerPick: id }); track("opportunity_clicked", { kind: id }); };
  const job = O.filter((o) => !o.common), common = O.filter((o) => o.common);

  const card = (o: (typeof O)[number]) => {
    const i = O.indexOf(o), A = CAREER_AGENTS[o.id];
    return (
      <div key={o.id} className={`opp pickable${o.id === picked.id ? " picked" : ""}`} role="button" tabIndex={0} aria-pressed={o.id === picked.id}
        onClick={() => pick(o.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(o.id); } }}>
        <div className="row between nowrap" style={{ alignItems: "flex-start" }}>
          <span className={`over ${i === 0 ? "coral" : ""}`}>{A.title}</span>
          {o.id === picked.id ? <span className="chip coral">Your pick</span> : i === 0 ? <span className="chip lilac">Recommended</span> : <span className="pick-ring" aria-hidden="true" />}
        </div>
        <h3 style={{ fontSize: 20 }}>{o.title}</h3>
        <span className="soft">{A.does}.</span>
        <div className="row">
          <span className="chip mint">Impact: {o.impact}</span>
          <span className="chip sun">Effort: {o.effort}</span>
          <span className="soft small">About {Math.round((A.before - A.after) / 60)} hours a week back</span>
          {i === 0 && o.id === picked.id && <span className="chip lilac">Recommended</span>}
        </div>
      </div>
    );
  };

  return (
    <div className="ob wide">
      <div className="row between"><Logo /><BackLink href="/career/map" label="My map" /></div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="over coral">Your AI agents</span>
        <h1 style={{ fontSize: 30 }}>Where AI can help your work first</h1>
        <p className="soft" style={{ fontSize: 16 }}>Ranked from what you told us. We recommend the top one, but you choose. <strong>Tap the agent you want</strong>, then watch it do the work.</p>
      </div>
      {job.length > 0 && <><span className="over">For your job</span><div className="stack" style={{ gap: 12 }}>{job.map(card)}</div></>}
      <span className="over">Everyday work every job shares</span>
      <div className="stack" style={{ gap: 12 }}>{common.map(card)}</div>
      <div className="opp-go">
        <Foh mood="cheering" size={44} />
        <button className="btn btn-primary" style={{ flex: 1, minWidth: 0 }} onClick={() => { set({ careerPick: picked.id }); track("imagine_started", { kind: picked.id }); router.push(`/career/preview/${picked.id}`); }}>
          Watch {CAREER_AGENTS[picked.id].name}, your {CAREER_AGENTS[picked.id].short.toLowerCase()} agent ›
        </button>
      </div>
      <Link className="btn btn-ghost" href="/career/levels" style={{ alignSelf: "center" }}>Skip to the levels</Link>
    </div>
  );
}
