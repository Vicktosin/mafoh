import { Suspense } from "react";
import { notFound } from "next/navigation";
import { JOBS } from "@mafoh/agents/catalogue";
import { PreviewView } from "./view";

/** "A day", then one tab per job in the agent catalogue. */
const TABS = ["day", ...JOBS.map((j) => j[0] as string)];

async function PreviewInner({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params;
  if (!TABS.includes(tab)) notFound();
  return <PreviewView tab={tab} />;
}

export default function PreviewPage(props: { params: Promise<{ tab: string }> }) {
  return (
    <Suspense fallback={<div className="ob wide"><div className="skel" style={{ height: 520, marginTop: 60 }} /></div>}>
      <PreviewInner {...props} />
    </Suspense>
  );
}