import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CAREER_AGENTS } from "@mafoh/career/agents";
import { CareerPreview } from "./view";

async function Inner({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params;
  if (!(tab in CAREER_AGENTS)) notFound();
  return <CareerPreview tab={tab as keyof typeof CAREER_AGENTS} />;
}

export default function CareerPreviewPage(props: { params: Promise<{ tab: string }> }) {
  return <Suspense fallback={<div className="ob wide"><div className="skel" style={{ height: 520, marginTop: 60 }} /></div>}><Inner {...props} /></Suspense>;
}
