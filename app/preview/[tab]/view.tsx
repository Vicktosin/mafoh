"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@mafoh/ui";
import { PhonePlayer } from "@mafoh/ui/phone";
import { SwipeTabs, PrevNext } from "@mafoh/ui/swipe-tabs";
import { usePrefs } from "@mafoh/ui/prefs";
import { JOBS, type JobId } from "@mafoh/agents/catalogue";
import { makeWorld } from "@mafoh/simulation/world";
import { previewScenes, previewImpact, trafficNotif, sceneApps } from "@mafoh/simulation";
import { bizNameOf, useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";

const HEAD: Record<string, (n: string) => string> = {
  day: (n) => `This is what ${n} could do for you`,
  marketing: (n) => `Your social media, run by ${n}`,
  ads: (n) => `Your ads, run by ${n}`,
  sales: (n) => `Your sales, with ${n}`,
  customers: () => "Your customers, answered",
  operations: () => "Your operations, handled",
};

export function PreviewView({ tab }: { tab: string }) {
  const { s, ready } = useFunnel();
  const prefs = usePrefs();
  // Results show for the tab they were opened on; changing tab goes back to the work.
  const [impactTab, setImpactTab] = useState<string | null>(null);
  const impact = impactTab === tab;
  const setImpact = (on: boolean) => setImpactTab(on ? tab : null);
  const name = s.agentName.trim() || "Dash";
  const jobsKey = (s.agentJobs.length ? s.agentJobs : JOBS.map((j) => j[0])).join(",");
  const jobs = useMemo(() => jobsKey.split(",") as JobId[], [jobsKey]);
  const bizName = bizNameOf(s);
  const answers = s.answers;
  const world = useMemo(() => makeWorld({ bizName, answers }), [bizName, answers]);
  const tabs = [{ id: "day", label: "A day", href: "/preview/day" }, ...jobs.map((id) => JOBS.find((j) => j[0] === id)).filter((j): j is (typeof JOBS)[number] => !!j).map(([id, label]) => ({ id, label, href: `/preview/${id}` }))];
  const index = tabs.findIndex((t) => t.id === tab);

  useEffect(() => { track("preview_tab_viewed", { tab, index }); }, [tab, index]);

  const scenes = useMemo(() => {
    if (!ready) return null;
    const t = tab as "day" | JobId;
    return impact ? previewImpact(t, name, jobs, world, 7) : previewScenes(t, name, jobs, world);
  }, [ready, tab, impact, name, jobs, world]);
  const apps = useMemo(() => (scenes ? sceneApps(scenes) : new Set<string>()), [scenes]);

  if (!ready || !scenes) return <div className="ob wide"><div className="skel" style={{ height: 520, marginTop: 60 }} /></div>;
  const job = JOBS.find((j) => j[0] === tab);
  const head = HEAD[tab]?.(name) ?? `${job?.[1] ?? "Your business"}, handled by ${name}`;
  let seed = 1;

  return (
    <div className="ob wide">
      <div className="row between"><Logo /><span className="chip lilac">Simulated preview</span></div>
      <div className="stack" style={{ gap: 4 }}>
        <span className="over coral">{name} at work in {bizNameOf(s)}</span>
        <h1 style={{ fontSize: 28 }}>{head}</h1>
      </div>
      <SwipeTabs tabs={tabs} active={tab} />
      <div className="card stack" style={{ gap: 10, padding: 16 }}>
        <span className="over coral">{impact ? "The results, one week later" : `Watch ${name} work`}</span>
        <PhonePlayer
          key={`${tab}:${impact}`}
          source={{ kind: "scenes", scenes }}
          agentName={name}
          bizName={bizNameOf(s)}
          bizType={s.answers.type ?? 7}
          items={world.items.map(({ n, p }) => ({ n, p }))}
          hours={world.hours}
          delivery={world.delivery}
          lowData={!!prefs.lowdata}
          traffic={() => trafficNotif(world, name, apps, seed++)}
          aiImages
          next={impact ? undefined : { label: "Done. Watch the results", onClick: () => setImpact(true) }}
        />
        {impact && <button className="btn btn-ghost btn-sm" style={{ alignSelf: "center" }} onClick={() => setImpact(false)}>Watch {name} work again</button>}
      </div>
      <p className="soft small">Simulated preview based on your Check-up answers and typical results for similar businesses. Not a guarantee.</p>
      <div className="card deep stack" style={{ gap: 10 }}>
        <strong style={{ fontSize: 18 }}>Want {name} for real?</strong>
        <span className="soft">Learn to build it yourself, step by step, and practise with it safely before it ever touches a real customer.</span>
        <Link className="btn btn-primary" href="/levels" style={{ alignSelf: "flex-start" }}>Learn to build {name}</Link>
      </div>
      <PrevNext tabs={tabs} active={tab} onNext={() => track("preview_next_clicked", {})} />
    </div>
  );
}
