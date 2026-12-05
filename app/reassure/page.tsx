import Link from "next/link";
import { Suspense } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { Skeleton } from "@mafoh/ui/shell";
import { REASSURE, type GoalId } from "@mafoh/funnel/content";
import { PLACE } from "@mafoh/learning/content";
import { requireLearner } from "../lib/learner";

async function ReassureInner() {
  const { user } = await requireLearner();
  const [h, p] = REASSURE[(user.goal as GoalId) ?? "grow"] ?? REASSURE.grow;
  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="soft small">Quick check</span></div>
      <div className="spacer" />
      <Foh mood="reassuring" size={92} className="foh-bob" />
      <h1 style={{ fontSize: 30 }}>{h}</h1>
      <p className="soft" style={{ fontSize: 16 }}>{p}</p>
      <div className="card stack" style={{ gap: 8 }}>
        <strong style={{ fontSize: 16 }}>A quick check, about 5 minutes</strong>
        <span className="soft">{PLACE.length} one-tap questions and 1 small task</span>
        <span className="soft">No wrong answers: it just finds your starting level</span>
        <span className="soft">Your answer on AI use is already filled in from your Check-up</span>
      </div>
      <div className="spacer" />
      <Link className="btn btn-primary btn-block" href="/placement">Start the check</Link>
    </div>
  );
}

export default function Reassure() {
  return <Suspense fallback={<Skeleton />}><ReassureInner /></Suspense>;
}
