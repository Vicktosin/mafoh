import { Suspense } from "react";
import { usd } from "@mafoh/shared/format";
import { Skeleton } from "@mafoh/ui/shell";
import { overview } from "@mafoh/admin/api";
import { adminGate, kobo } from "./ui";

async function Inner() {
  return adminGate(undefined, "/admin", async (a) => {
    const o = await overview(a);
    const tiles: [string, string, string][] = [
      ["Check-ups started", String(o.checkups), "All time"],
      ["Check-ups completed", String(o.completed), "All time"],
      ["Learners", String(o.signups), "Signed up"],
      ["Payments", String(o.paid), `${kobo(o.revenueKobo)}${o.revenueUsdCents ? ` + ${usd(o.revenueUsdCents / 100)}` : ""} revenue`],
      ["Check-up to paid", `${o.conversion}%`, "Completed Check-ups that paid"],
      ["Practice runs", String(o.runsWeek), "Last 7 days"],
      ["AI cost today", kobo(o.aiTodayKobo), `${kobo(o.aiWeekKobo)} this week`],
      ["AI errors", String(o.aiErrors), "Failed calls, last 7 days"],
      ["Safety blocks", String(o.guardBlocks), "Last 7 days"],
    ];
    return (
      <>
        <h1 style={{ fontSize: 28 }}>Overview</h1>
        <div className="sims">{tiles.map(([t, n, s]) => <div key={t} className="card stat"><span className="over">{t}</span><div className="disp num">{n}</div><span className="soft small">{s}</span></div>)}</div>
        <p className="soft small">Figures contain no personal data. AI cost is zero while every agent uses the built-in practice model.</p>
      </>
    );
  });
}

export default function AdminHome() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
