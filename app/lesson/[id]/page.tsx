import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { BackLink } from "@mafoh/ui/prefs";
import { lessonFor } from "@mafoh/learning/server";
import { latestAnswers } from "@mafoh/funnel/server";
import { opportunities } from "@mafoh/funnel/map";
import { AGENTS } from "@mafoh/agents/catalogue";
import { LEVELS } from "@mafoh/learning/content";
import { learnerSummary } from "../../lib/learner";
import { Locked, PageHint } from "../../components/parts";
import { LessonPlayer } from "./player";
import { getOrCreateTwin } from "@mafoh/simulation/store";
import { missionView } from "@mafoh/missions/server";
import { getFlag } from "@mafoh/admin/settings";
import { BIZ_TYPES } from "@mafoh/ui/phone/apps";
import { careerContext, resolveCsim } from "@mafoh/career/server";
import { careerOpportunities } from "@mafoh/career/map";

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await learnerSummary();
  const L = await lessonFor(s.uid, id, s.access);
  if (!L) notFound();
  if (L.locked) {
    return <Shell active="roadmap"><Locked title="This lesson is locked" text="Unlock this level to keep going." href={`/pay?level=${L.level}`} cta="See the price" /></Shell>;
  }
  const answers = (await latestAnswers(s.uid)) ?? {};
  const levelDef = LEVELS[L.level.code];
  const def = levelDef?.lessons[L.lesson.order];
  let mission = null, phoneBiz = null;
  if (L.lesson.lab === "mission" && L.lesson.missionId) {
    const w = (await getOrCreateTwin(s.uid, async () => ({ bizName: s.biz?.name ?? "Your business", answers }))).state;
    mission = await missionView(s.uid, L.lesson.missionId, w, await getFlag("live_ask_ai").catch(() => false));
    phoneBiz = { name: w.bizName, typeLabel: BIZ_TYPES[w.bizType] ?? "Business", items: w.items.map((i) => ({ n: i.n, p: i.p })), hours: w.hours, delivery: w.delivery, volume: w.volume };
  }
  let career = null;
  if (levelDef?.career) {
    const c = await careerContext(s.uid);
    career = { world: c.world, csim: resolveCsim(def?.csim, c.answers), opps: careerOpportunities(c.answers).slice(0, 6).map((o) => ({ id: o.id, title: o.title, impact: o.impact, effort: o.effort })) };
  }
  const ran: Record<string, { score: number }> = {};
  s.runs.forEach((r) => { if (!ran[r.kind]) ran[r.kind] = { score: Math.round(r.score ?? 0) }; });
  return (
    <Shell active={def?.sim ? "labs" : "roadmap"}>
      <PageHint s={s} route="lesson" />
      <div className="row between"><BackLink href={`/level/${L.level.code}`} label={`Level ${L.level.n}`} /><span className="soft small" style={{ fontWeight: 700 }}>Lesson {L.lesson.order + 1} of {L.level.count}</span></div>
      <LessonPlayer
        lesson={{ id: L.lesson.id, title: L.lesson.title, mins: L.lesson.mins, lab: L.lesson.lab, order: L.lesson.order, level: L.level.code, levelN: L.level.n, count: L.level.count, next: L.next, habit: L.lesson.habit, outcome: L.lesson.outcome, missionId: L.lesson.missionId }}
        def={{ pv: def?.pv ?? null, sim: def?.sim ?? null }}
        segments={L.segments}
        questions={L.questions.map((q) => ({ id: q.id, text: q.text, options: q.options, tsS: q.tsS, segmentId: q.segmentId }))}
        progress={L.progress}
        biz={{ name: s.biz?.name ?? "Your business", type: s.biz?.type ?? answers.type ?? 7 }}
        opps={career ? career.opps : opportunities(answers).map((o) => ({ id: o.id, title: o.title, impact: o.impact, effort: o.effort }))}
        timeAnswers={answers.time ?? []}
        timeOther={answers.timeOther ?? ""}
        ran={ran}
        mission={mission}
        phoneBiz={phoneBiz}
        career={career}
        agentTitles={Object.fromEntries(Object.entries(AGENTS).map(([k, a]) => [k, { title: a.title, short: a.short }]))}
      />
    </Shell>
  );
}

export default function LessonPage(props: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
