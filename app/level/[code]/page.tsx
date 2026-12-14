import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@mafoh/ui";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { BackLink } from "@mafoh/ui/prefs";
import { learnerSummary, nextLesson } from "../../lib/learner";
import { Rail, PageHint, HabitChip, LevelSummary } from "../../components/parts";

async function Inner({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const s = await learnerSummary();
  const L = s.levels.find((l) => l.code === code);
  if (!L) notFound();
  if (L.comingSoon) return <Shell active="roadmap" rail={<Rail s={s} />}><BackLink href="/roadmap" label="Roadmap" /><LevelSummary l={L} /></Shell>;
  const nx = nextLesson(s);
  const done = L.lessons.filter((x) => x.done).length;
  const allDone = done === L.lessons.length;
  const pct = L.passed ? 100 : Math.round((done / L.lessons.length) * 100);
  return (
    <Shell active="roadmap" rail={<Rail s={s} />}>
      <PageHint s={s} route="level" />
      <div className="row between"><BackLink href="/roadmap" label="Roadmap" /><span className={`chip ${L.passed ? "mint" : "line"}`}>{L.passed ? "Completed" : `${pct}% done`}</span></div>
      <div className="stack" style={{ gap: 4 }}>
        <span className="over coral">Level {L.n}</span>
        <h1 style={{ fontSize: 30 }}>{L.name}</h1>
        <p className="soft">{L.lessons.length} lessons and a challenge · Certificate: {L.cert}</p>
      </div>
      <div className="track mint"><b style={{ width: `${pct}%` }} /></div>
      <div className="card lvlcard" style={{ padding: "8px 16px" }}>
        {L.lessons.map((l) => {
          const now = nx?.lesson?.id === l.id;
          return (
            <Link key={l.id} className="lrow" href={l.open ? `/lesson/${l.id}` : `/pay?level=${L.code}`}>
              <span className={`st ${l.done ? "done" : now ? "now" : ""}`}>{l.done ? <Icon name="check" /> : l.open ? l.i + 1 : <Icon name="lock" />}</span>
              <span className="t">
                {l.module && <span className="soft small" style={{ display: "block" }}>{l.module}</span>}{l.title}
                {l.outcome && <span className="soft small" style={{ display: "block", fontWeight: 500 }}>{l.outcome}</span>}
              </span>
              <span className="stack" style={{ gap: 4, alignItems: "flex-end" }}><HabitChip habit={l.habit} /><span className="soft small">{l.mins + 10} min</span></span>
            </Link>
          );
        })}
        <Link className="lrow" href={allDone ? `/challenge/${L.code}` : `/level/${L.code}`} aria-disabled={!allDone}>
          <span className={`st ${L.passed ? "done" : ""}`}>{L.passed ? <Icon name="check" /> : "C"}</span>
          <span className="t">Level {L.n} challenge<span className="soft small" style={{ display: "block" }}>{allDone ? "Pass with 4 of 5 to earn your certificate" : "Opens when you finish all lessons"}</span></span>
        </Link>
      </div>
      {L.lessons.some((x) => !x.open) && <Link className="btn btn-primary" href={`/pay?level=${L.code}`} style={{ alignSelf: "flex-start" }}>Unlock Level {L.n}</Link>}
      {L.passed && L.verifyCode && <Link className="btn btn-secondary" href={`/cert/${L.code}`} style={{ alignSelf: "flex-start" }}>See my certificate</Link>}
    </Shell>
  );
}

export default function LevelPage(props: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
