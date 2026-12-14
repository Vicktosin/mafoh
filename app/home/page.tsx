import Link from "next/link";
import { Suspense } from "react";
import { Icon, Spot } from "@mafoh/ui";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { ThemeButton } from "@mafoh/ui/prefs";
import { AGENTS, AGENT_ORDER } from "@mafoh/agents/catalogue";
import { problemText } from "@mafoh/funnel/map";
import { latestAnswers } from "@mafoh/funnel/server";
import { LEVELS } from "@mafoh/learning/content";
import { learnerSummary, nextLesson } from "../lib/learner";
import { Rail, LevelSummary } from "../components/parts";
import { GuideCard } from "../components/guide";
import { CAREER_AGENTS } from "@mafoh/career/agents";
import { careerContext } from "@mafoh/career/server";
import { careerOpportunities, problemOf } from "@mafoh/career/map";

const greet = () => { const h = new Date().getHours(); return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"; };
const SPOT_OF: Record<string, string> = { L1: "Basics", L2: "Automate", BL3: "BizMap", CL3: "BizMap" };

async function HomeInner() {
  const s = await learnerSummary();
  const answers = (await latestAnswers(s.uid)) ?? {};
  const nx = nextLesson(s);
  const C = s.career ? await careerContext(s.uid) : null;
  const levelsHref = C ? "/career/levels" : "/levels";
  const careerIds = C ? careerOpportunities(C.answers).slice(0, 4).map((o) => o.id) : [];
  const total = s.levels.reduce((a, l) => a + l.lessons.length + 1, 0);
  const doneAll = s.levels.reduce((a, l) => a + l.lessons.filter((x) => x.done).length + (l.passed ? 1 : 0), 0);
  const goalPct = Math.round((doneAll / total) * 100);
  const startN = LEVELS[s.start as keyof typeof LEVELS]?.n ?? 1;
  const ran = new Map<string, (typeof s.runs)[number]>();
  s.runs.forEach((r) => { if (!ran.has(r.kind)) ran.set(r.kind, r); });

  return (
    <Shell active="home" rail={<Rail s={s} />}>
      <div className="row between" style={{ alignItems: "flex-start" }}>
        <div className="stack" style={{ gap: 2 }}>
          <h1 style={{ fontSize: 28 }}>Good {greet()}{s.user.name ? `, ${s.user.name}` : ""}</h1>
          <p className="soft">{C ? `${C.world.company} · Mafoh for Work` : `${s.biz?.name ?? "Your business"} · Mafoh for Business`}</p>
        </div>
        <div className="row">
          <span className="chip sun"><Icon name="flame" /> {s.streak.days}-day streak</span>
          <span className="chip mint">+{(s.streak.minutesSaved / 60).toFixed(1)} hrs saved</span>
          <span className="chip lilac">{s.xp.rank.name} · {s.xp.total} XP</span>
          <ThemeButton />
        </div>
      </div>
      {s.paid && <GuideCard steps={s.steps} guide={s.guide} autoJourney />}
      {!s.paid && (
        <Link className="card row nowrap" href={levelsHref} style={{ background: "var(--sun-soft)", borderColor: "transparent", textDecoration: "none" }}>
          <Icon name="lock" size={22} /><span><strong>You&apos;re on the free plan.</strong> <span className="soft">Unlock all simulators and lessons.</span></span>
        </Link>
      )}
      <div className="grid2">
        <div className="card deep stack" style={{ padding: 22 }}>
          <span className="over">Your goal</span>
          <h2 style={{ fontSize: 23 }}>{C ? (problemOf(C.answers).length > 110 ? problemOf(C.answers).slice(0, 107).trimEnd() + "…" : problemOf(C.answers)) : problemText(answers, (s.user.goal as never) ?? null)}</h2>
          <div className="track"><b style={{ width: `${goalPct}%` }} /></div>
          <span style={{ fontSize: 13 }}>{goalPct}% of the way · Started at Level {startN}</span>
        </div>
        <div className="card stack" style={{ padding: 22 }}>
          {!nx ? (
            <><h3 style={{ fontSize: 21 }}>You&apos;ve finished everything available</h3><p className="soft">Level 4 arrives in a later release, included in your plan.</p></>
          ) : !nx.lesson ? (
            <>
              <div className="row nowrap"><Spot name="Grow" /><div className="stack" style={{ gap: 2, minWidth: 0 }}><span className="over coral">Level {nx.level.n} · Challenge</span><h3 style={{ fontSize: 21 }}>{nx.level.name} challenge</h3></div></div>
              <p className="soft">5 questions. Pass with 4 or more to earn your certificate.</p>
              <Link className="btn btn-primary" href={`/challenge/${nx.level.code}`} style={{ alignSelf: "flex-start" }}>Start the challenge</Link>
            </>
          ) : (
            <>
              <div className="row nowrap"><Spot name={SPOT_OF[nx.level.code] ?? "Basics"} /><div className="stack" style={{ gap: 2, minWidth: 0 }}><span className="over coral">Level {nx.level.n} · Lesson {nx.lesson.i + 1} of {nx.level.lessons.length}</span><h3 style={{ fontSize: 21 }}>{nx.lesson.title}</h3></div></div>
              <p className="soft">About {nx.lesson.mins + 20} minutes: video, quick recall, practice, lab and a try on your own {C ? "work" : "business"}.</p>
              <Link className="btn btn-primary" href={nx.lesson.open ? `/lesson/${nx.lesson.id}` : levelsHref} style={{ alignSelf: "flex-start" }}>
                {nx.lesson.open ? (nx.level.lessons.some((x) => x.done) ? "Continue" : "Start lesson") : <><Icon name="lock" /> Unlock to continue</>}
              </Link>
            </>
          )}
        </div>
      </div>
      <h2 style={{ fontSize: 20 }}>Your agents</h2>
      <div className="sims">
        {C ? careerIds.map((k) => {
          const a = CAREER_AGENTS[k];
          return (
            <div key={k} className="card stack" style={{ gap: 6, padding: 16 }}>
              <strong>{a.name} · {a.title}</strong>
              <Link className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} href={`/career/practice/${k}`}>Practise</Link>
            </div>
          );
        }) : AGENT_ORDER.slice(0, 4).map((k) => {
          const a = AGENTS[k], r = ran.get(k);
          return (
            <div key={k} className="card row nowrap" style={{ gap: 12, padding: 16 }}>
              <Spot name={a.ic} small />
              <div className="stack" style={{ gap: 6, flex: 1, minWidth: 0 }}>
                <strong>{a.title}</strong>
                {r && <span className="soft small">Last run: scored {Math.round(r.score ?? 0)} of 100</span>}
                <Link className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} href={s.paid ? `/build/${k}` : levelsHref}>{s.paid ? (r ? "Run again" : "Open") : <><Icon name="lock" /> Unlock</>}</Link>
              </div>
            </div>
          );
        })}
      </div>
      <Link className="card row nowrap between" href={C ? "/career/map" : "/map"} style={{ textDecoration: "none" }}>
        <span className="row nowrap"><Spot name="BizMap" small /><span className="stack" style={{ gap: 0 }}><strong>Your {C ? "Career" : "Business"} Map</strong><span className="soft small">See your map and opportunities</span></span></span>
        <Icon name="roadmap" size={22} />
      </Link>
      <h2 style={{ fontSize: 20 }}>Your levels</h2>
      <div className="stack" style={{ gap: 10 }}>
        {s.levels.map((l) => <LevelSummary key={l.code} l={l} />)}
      </div>
      <div className="rail-mobile stack"><Rail s={s} /></div>
    </Shell>
  );
}

export default function Home() {
  return <Suspense fallback={<Skeleton />}><HomeInner /></Suspense>;
}
