"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Foh, Logo, Spot } from "@mafoh/ui";
import { ThemeButton } from "@mafoh/ui/prefs";
import { READY } from "@mafoh/funnel/map";
import { careerMap } from "@mafoh/career/map";
import { roleIdOf, roleOf } from "@mafoh/career/content";
import { industryOf } from "@mafoh/career/industries";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";

const COLS = ["#FF5B3A", "#FFC53D", "#1FC28B", "#B9A7FF", "#1A1B3A", "#7FE5C0"];

/** The Career Map: where the working week goes, and how soon AI can help with each part. */
export default function CareerMapPage() {
  const { s, ready } = useFunnel();
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { if (ready) track("map_viewed", {}); }, [ready]);
  if (!ready) return <div className="ob wide"><div className="skel" style={{ height: 420, marginTop: 60 }} /></div>;
  if (s.career.role == null) return (
    <div className="ob"><div className="row between"><Logo /></div><div className="spacer" />
      <h1 style={{ fontSize: 28 }}>Take the Career Check-up first</h1><p className="soft">Three short pages, then your Career Map is ready.</p>
      <Link className="btn btn-primary btn-block" href="/career">Start my Career Check-up</Link><div className="spacer" /></div>
  );

  const { parts: P, top, matched, problem } = careerMap(s.career);
  const cur = P.find((p) => p.id === sel) ?? top;
  const R = 80, C = 2 * Math.PI * R;
  const offsets = P.reduce<number[]>((a, p, i) => [...a, i === 0 ? 0 : a[i - 1] + (C * P[i - 1].pct) / 100], []);
  const role = roleOf(roleIdOf(s.career));
  const industry = industryOf(s.career.industry)?.label ?? s.career.industryOther?.trim() ?? "";
  const who = s.ownerName.trim() ? `${s.ownerName.trim().split(" ")[0]}'s work` : role.id === "seeker" ? "Your job search" : "Your work";

  return (
    <div className="ob wide">
      <div className="row between"><Logo /><ThemeButton /></div>
      {s.notNow && <div className="feedback"><Foh mood="reassuring" size={40} /><span>No problem. Your Career Map stays free. Come back anytime.</span></div>}
      <div className="stack" style={{ gap: 6 }}>
        <span className="over coral">Your AI Career Map</span>
        <h1 style={{ fontSize: 32 }}>{who}</h1>
        <span className="row" style={{ gap: 6 }}>
          <span className="chip lilac">{role.label}{s.company.trim() ? ` · ${s.company.trim()}` : ""}</span>
          {industry && <span className="chip sun">{industry}</span>}
        </span>
        {s.career.about?.trim() && <p className="soft">{s.career.about.trim()}</p>}
        {s.career.workday?.trim() && (
          <details className="soft small"><summary style={{ cursor: "pointer", fontWeight: 700 }}>Your typical day, as you told us</summary><p style={{ marginTop: 6, whiteSpace: "pre-line" }}>{s.career.workday.trim()}</p></details>
        )}
      </div>
      <div className="card deep stack" style={{ gap: 10, padding: 22 }}>
        <span className="over">From your Check-up, this is what is hardest right now</span>
        <p className="disp" style={{ fontSize: 24, lineHeight: 1.2, color: "#fff" }}>{problem.charAt(0).toUpperCase() + problem.slice(1)}</p>
        <div className="stack" style={{ gap: 8, background: "rgba(255,255,255,.08)", borderRadius: 16, padding: 14 }}>
          <span className="chip coral" style={{ alignSelf: "flex-start" }}>What we found</span>
          <span style={{ fontSize: 15, lineHeight: 1.5 }}>
            {matched ? <>This shows up in <strong>{top.k}</strong>, about {top.pct}% of your week.</> : <><strong>{top.k}</strong> takes the biggest share of your week, about {top.pct}%.</>}{" "}{READY[top.ready][3]}
          </span>
        </div>
      </div>
      <div className="card stack" style={{ gap: 14, padding: 20 }}>
        <div className="stack" style={{ gap: 2 }}><strong style={{ fontSize: 18 }}>Where your week goes</strong><span className="soft small">The everyday work every job shares, and the core work of yours. Tap a part to see more.</span></div>
        <div className="pie-wrap">
          <svg viewBox="0 0 220 220" className="pie" role="img" aria-label="Pie chart of where your week goes">
            {P.map((p, i) => {
              const len = (C * p.pct) / 100, gap = P.length > 1 ? 3 : 0;
              return (
                <circle key={p.id} className="pie-seg" onClick={() => setSel(p.id)} cx="110" cy="110" r={R} fill="none" stroke={COLS[i % COLS.length]}
                  strokeWidth={p.id === cur.id ? 40 : 30} strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-offsets[i]} transform="rotate(-90 110 110)">
                  <title>{`${p.k}: about ${p.pct}%`}</title>
                </circle>
              );
            })}
            <text x="110" y="102" textAnchor="middle" className="pie-n">{cur.pct}%</text>
            <text x="110" y="126" textAnchor="middle" className="pie-l">{cur.k.length > 16 ? cur.k.split(" ")[0] : cur.k}</text>
          </svg>
          <div className="pie-sel">
            <div className="row nowrap" style={{ gap: 10 }}>
              <Spot name={cur.ic} small />
              <div className="stack" style={{ gap: 2, minWidth: 0 }}><strong>{cur.k}</strong><span className={`chip ${READY[cur.ready][2]}`} style={{ alignSelf: "flex-start", whiteSpace: "normal", display: "inline-block", lineHeight: 1.35 }}><strong>{READY[cur.ready][0]}.</strong> {READY[cur.ready][1]}</span></div>
            </div>
            <span className="soft small">About {cur.pct}% of your week · {cur.note}</span>
          </div>
        </div>
        <div className="pie-leg">
          {P.map((p, i) => (
            <button key={p.id} className={`pl-item ${p.id === cur.id ? "on" : ""}`} aria-pressed={p.id === cur.id} onClick={() => setSel(p.id)}>
              <i style={{ background: COLS[i % COLS.length] }} /><span>{p.k}</span><strong>{p.pct}%</strong>
            </button>
          ))}
        </div>
        <p className="soft small">Shares are estimates from what you told us. They get sharper as you use Mafoh.</p>
      </div>
      <div className="row" style={{ justifyContent: "center" }}>
        <Link className="btn btn-primary" href="/career/agents" style={{ minWidth: "min(100%,340px)" }}>See how AI can help</Link>
        <Link className="btn btn-ghost" href="/career/checkup">Change my answers</Link>
      </div>
    </div>
  );
}
