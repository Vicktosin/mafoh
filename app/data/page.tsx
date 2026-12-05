import { Suspense } from "react";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { getOrCreateTwin } from "@mafoh/simulation/store";
import { latestAnswers } from "@mafoh/funnel/server";
import { learnerSummary } from "../lib/learner";
import { PageHint } from "../components/parts";
import { DataView } from "./view";

async function DataInner({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const s = await learnerSummary();
  const answers = (await latestAnswers(s.uid)) ?? {};
  const twin = await getOrCreateTwin(s.uid, async () => ({ bizName: s.biz?.name ?? "Your business", answers }));
  const files = s.files.map((f) => ({ id: f.id, kind: f.kind, name: f.name, status: f.status, extracted: f.extracted as { items?: { n: string; p: number; stock?: number }[]; records?: number } | null }));
  const w = twin.state;
  const view = <DataView onboarding={next === "1"} bizName={s.biz?.name ?? "Your business"} files={files} items={w.items.map((i) => ({ n: i.n, p: i.p, stock: i.stock }))} info={{ hours: w.hours, delivery: w.delivery, fee: w.fee, returns: w.returns }} />;
  if (next === "1") return <div className="ob wide">{view}</div>;
  return <Shell active="labs"><PageHint s={s} route="data" />{view}</Shell>;
}

export default function DataPage(props: { searchParams: Promise<{ next?: string }> }) {
  return <Suspense fallback={<Skeleton />}><DataInner {...props} /></Suspense>;
}
