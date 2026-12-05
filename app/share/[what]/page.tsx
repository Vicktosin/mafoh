import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { referralStats } from "@mafoh/engagement/server";
import { LEVELS } from "@mafoh/learning/content";
import { learnerSummary } from "../../lib/learner";
import { ShareView } from "./view";

async function Inner({ params }: { params: Promise<{ what: string }> }) {
  const { what: raw } = await params;
  const what = ["L1", "L2", "BL3", "map", "invite"].includes(raw) ? raw : "invite";
  const s = await learnerSummary();
  const L = LEVELS[what as keyof typeof LEVELS];
  const stats = await referralStats(s.uid);
  return <ShareView what={what} name={s.user.name ?? ""} refCode={s.user.refCode ?? ""} hours={s.streak.minutesSaved / 60} level={L ? { n: L.n, name: L.name } : null} invited={stats.invited} paid={stats.paid} />;
}

export default function SharePage(props: { params: Promise<{ what: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
