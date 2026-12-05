import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { latestAnswers } from "@mafoh/funnel/server";
import { requireLearner } from "../lib/learner";
import { PlacementView } from "./view";

async function Inner() {
  const { session } = await requireLearner();
  const ai = (await latestAnswers(session.uid))?.ai;
  return <PlacementView aiPrefill={ai ?? null} />;
}

export default function Placement() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
