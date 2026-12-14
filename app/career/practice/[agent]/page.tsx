import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { BackLink } from "@mafoh/ui/prefs";
import { CAREER_AGENTS } from "@mafoh/career/agents";
import type { CareerAgentId } from "@mafoh/career/content";
import { careerContext } from "@mafoh/career/server";
import { canOpenLevel } from "@mafoh/billing/server";
import { learnerSummary } from "../../../lib/learner";
import { Locked } from "../../../components/parts";
import { CareerLab } from "../../../components/career-lab";

async function Inner({ params }: { params: Promise<{ agent: string }> }) {
  const { agent } = await params;
  if (!(agent in CAREER_AGENTS)) notFound();
  const id = agent as CareerAgentId, A = CAREER_AGENTS[id];
  const s = await learnerSummary();
  if (!canOpenLevel(s.access, "CL3")) {
    return <Shell active="labs"><Locked title={`Practise with ${A.name}`} text="Career Level 3 unlocks every work simulator." href="/career/levels" cta="See the levels" /></Shell>;
  }
  const { world } = await careerContext(s.uid);
  return (
    <Shell active="labs">
      <BackLink href="/sims" label="Simulators" />
      <h1 style={{ fontSize: 28 }}>{A.title}</h1>
      <p className="soft">{A.pitch}</p>
      <CareerLab agent={id} world={world} />
      <Link className="btn btn-ghost btn-sm" href="/sims" style={{ alignSelf: "flex-start" }}>Try another agent</Link>
    </Shell>
  );
}

export default function CareerPractice(props: { params: Promise<{ agent: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
