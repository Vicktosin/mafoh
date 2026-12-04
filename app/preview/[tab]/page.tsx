import { notFound } from "next/navigation";
import { PreviewView } from "./view";

const TABS = ["day", "customers", "sales", "marketing", "operations", "money", "bookings", "staff", "followups", "admin", "insights", "website", "content"];

export default async function PreviewPage({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params;
  if (!TABS.includes(tab)) notFound();
  return <PreviewView tab={tab} />;
}
