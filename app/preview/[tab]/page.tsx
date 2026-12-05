import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PreviewView } from "./view";

const TABS = ["day", "customers", "sales", "marketing", "operations", "money", "bookings", "staff", "followups", "admin", "insights", "website", "content"];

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