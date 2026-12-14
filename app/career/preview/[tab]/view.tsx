"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Logo } from "@mafoh/ui";
import { usePrefs } from "@mafoh/ui/prefs";
import { SwipeTabs, PrevNext } from "@mafoh/ui/swipe-tabs";
import { WorkPlayer } from "@mafoh/ui/work";
import { CAREER_AGENTS, idealConfig } from "@mafoh/career/agents";
import type { CareerAgentId } from "@mafoh/career/content";
import { careerOpportunities, hoursBack } from "@mafoh/career/map";
import { careerScenes } from "@mafoh/career/scenes";
import { makeWorkWorld } from "@mafoh/career/world";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";

/** Free simulated preview for careers: the picked agent first, then the next three, each doing real work. */
export function CareerPreview({ tab }: { tab: CareerAgentId }) {
  const { s, ready } = useFunnel();
  const prefs = usePrefs();
  const [doneTab, setDoneTab] = useState<string | null>(null);
  const world = useMemo(() => makeWorkWorld({ name: s.ownerName, company: s.company, answers: s.career }), [s.ownerName, s.company, s.career]);
  const order = useMemo(() => {
    const ranked = careerOpportunities(s.career).map((o) => o.id);
    const first = s.careerPick ?? ranked[0];
    return [first, ...ranked.filter((x) => x !== first)].slice(0, 4);
  }, [s.career, s.careerPick]);
  const scenes = useMemo(() => careerScenes(tab, world, idealConfig(tab)), [tab, world]);
  if (!ready) return <div className="ob wide"><div className="skel" style={{ height: 520, marginTop: 60 }} /></div>;

  const ids = order.includes(tab) ? order : [tab, ...order.slice(0, 3)];
  const tabs = ids.map((id) => ({ id, label: CAREER_AGENTS[id].short, href: `/career/preview/${id}` }));
  const A = CAREER_AGENTS[tab];
  const done = doneTab === tab;
  const saved = Math.round((A.before - A.after) / 60);

  return (
    <div className="ob wide">
      <div className="row between"><Logo /><span className="chip lilac">Simulated preview</span></div>
      <div className="stack" style={{ gap: 4 }}>
        <span className="over coral">{A.name}, your {A.title.toLowerCase()}, at {world.company}</span>
        <h1 style={{ fontSize: 28 }}>{A.does}</h1>
      </div>
      <SwipeTabs tabs={tabs} active={tab} />
      <div className="card stack" style={{ gap: 10, padding: 16 }}>
        <span className="over coral">Watch {A.name} work</span>
        <WorkPlayer key={tab} scenes={scenes} agentName={A.name} apps={A.apps} company={world.company} lowData={!!prefs.lowdata}
          onEnd={() => { setDoneTab(tab); track("preview_tab_viewed", { tab, index: ids.indexOf(tab) }); }} />
      </div>
      {done && (
        <div className="card stack" style={{ gap: 10 }}>
          <span className="over coral">The result, every week</span>
          <div className="grid2" style={{ gap: 10 }}>
            <div className="card stack" style={{ gap: 2, padding: 14 }}><span className="over">Now</span><span className="disp" style={{ fontSize: 28 }}>{Math.round(A.before / 60)} hours</span><span className="soft small">a week on this</span></div>
            <div className="card stack mintc" style={{ gap: 2, padding: 14 }}><span className="over">With {A.name}</span><span className="disp" style={{ fontSize: 28 }}>{Math.max(1, Math.round(A.after / 60))} hours</span><span className="soft small">you check and approve</span></div>
          </div>
          <span className="soft">About <strong>{saved} hours a week back</strong>. With all {ids.length} agents here, about <strong>{hoursBack(ids)} hours a week</strong>: more time for the work that gets you noticed.</span>
        </div>
      )}
      <p className="soft small">Simulated preview based on your Check-up answers and typical results for similar jobs. Not a guarantee.</p>
      <div className="card deep stack" style={{ gap: 10 }}>
        <strong style={{ fontSize: 18 }}>Want {A.name} working for you?</strong>
        <span className="soft">Learn to build agents like {A.name} yourself, step by step, and practise on the work laptop before you use AI on your real job.</span>
        <Link className="btn btn-primary" href="/career/levels" style={{ alignSelf: "flex-start" }}>Learn to build {A.name}</Link>
      </div>
      <PrevNext tabs={tabs} active={tab} onNext={() => track("preview_next_clicked", {})} />
    </div>
  );
}
