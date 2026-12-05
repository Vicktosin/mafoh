import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { BackLink } from "@mafoh/ui/prefs";
import { challengeFor } from "@mafoh/learning/server";
import { learnerSummary } from "../../lib/learner";
import { Locked, PageHint } from "../../components/parts";
import { ChallengeView } from "./view";

async function Inner({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!["L1", "L2", "BL3"].includes(code)) notFound();
  const s = await learnerSummary();
  const L = s.levels.find((l) => l.code === code)!;
  const c = await challengeFor(s.uid, code as "L1", s.paid);
  let body: React.ReactNode;
  if ("error" in c) {
    body = c.error === "lessons" ? <Locked title="Finish the lessons first" text="The challenge opens when every lesson in this level is done." href={`/level/${code}`} cta="Back to the level" />
      : c.error === "wait" ? <Locked title="Have a short break first" text={`You can try again in ${Math.ceil((c.waitMs ?? 0) / 60000)} minutes. Have another look at the lessons meanwhile.`} href={`/level/${code}`} cta="Back to the lessons" />
      : <Locked title="This challenge is locked" text="Unlock the Business plan to keep going." href="/pay" />;
  } else body = <ChallengeView code={code} n={L.n} name={L.name} cert={L.cert} questions={c.questions} />;
  return (
    <Shell active="roadmap">
      <PageHint s={s} route="challenge" />
      <div className="row between"><BackLink href={`/level/${code}`} label={`Level ${L.n}`} /></div>
      {body}
    </Shell>
  );
}

export default function ChallengePage(props: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
