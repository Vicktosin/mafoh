"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Foh, Logo, Spot } from "@mafoh/ui";
import { ThemeButton } from "@mafoh/ui/prefs";
import { buildMap, READY } from "@mafoh/funnel/map";
import { bizNameOf, useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";

const COLS = ["#FF5B3A", "#FFC53D", "#1FC28B", "#B9A7FF", "#1A1B3A", "#7FE5C0"];

export default function MapPage() {
  const { s, set, ready } = useFunnel();
  // Animation plays only on the first view (spec 4, Business Map rules).
  const [doAnim] = useState(() => {
    if (typeof window === "undefined") return true;
    try { return !JSON.parse(localStorage.getItem("mafoh-funnel") || "{}").mapSeen; } catch { return true; }
  });
  useEffect(() => {
    if (!ready) return;
    if (!s.mapSeen) set({ mapSeen: true });
    track("map_viewed", {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  if (!ready) return <div className="ob wide"><div className="skel" style={{ height: 420, marginTop: 60 }} /></div>;

  const { parts: P, top, matched, problem } = buildMap(s.answers, s.goal);
  const sel = P.find((p) => p.k === s.mapSel) ?? top;
  const R = 80, C = 2 * Math.PI * R;
  const offsets = P.reduce<number[]>((a, p, i) => [...a, i === 0 ? 0 : a[i - 1] + (C * P[i - 1].pct) / 100], []);
  const quote = problem.charAt(0).toUpperCase() + problem.slice(1);

  return (
    <div className="ob wide">
      <div className="row between"><Logo /><ThemeButton /></div>
      {s.notNow && (
        <div className="feedback"><Foh mood="reassuring" size={40} /><span>No problem. Your map and opportunities stay free. Come back anytime.</span></div>
      )}
      <div className="stack" style={{ gap: 6 }}><span className="over coral">Your AI Business Map</span><h1 style={{ fontSize: 32 }}>{bizNameOf(s)}</h1></div>
      <div className="card deep stack" style={{ gap: 10, padding: 22 }}>
        <span className="over">From your Check-up, this is your biggest problem</span>
        <p className="disp" style={{ fontSize: 26, lineHeight: 1.15, color: "#fff" }}>{quote}</p>
        {s.answers.voice && !s.answers.problem && <span className="soft small">From your voice note</span>}
        <div className="stack" style={{ gap: 8, background: "rgba(255,255,255,.08)", borderRadius: 16, padding: 14 }}>
          <span className="chip coral" style={{ alignSelf: "flex-start" }}>What we found</span>
          <span style={{ fontSize: 15, lineHeight: 1.5 }}>
            {matched ? <>This shows up in <strong>{top.k}</strong>, which takes about {top.pct}% of your time.</> : <><strong>{top.k}</strong> takes the biggest share of your time, about {top.pct}%.</>}{" "}
            {READY[top.ready][0] === "Ready now" ? "AI can take a big part of this off your hands, starting now." : "AI can help here once a few basics are in place."}
          </span>
        </div>
      </div>
      <div className="card stack" style={{ gap: 14, padding: 20 }}>
        <div className="stack" style={{ gap: 2 }}><strong style={{ fontSize: 18 }}>Where your time goes</strong><span className="soft small">Your business in {P.length} parts. Tap a part to see more.</span></div>
        <div className="pie-wrap">
          <svg viewBox="0 0 220 220" className="pie" role="img" aria-label="Pie chart of where your time goes">
            {P.map((p, i) => {
              const len = (C * p.pct) / 100, gap = P.length > 1 ? 3 : 0;
              return (
                <circle key={p.k} className="pie-seg" onClick={() => set({ mapSel: p.k })} cx="110" cy="110" r={R} fill="none" stroke={COLS[i % COLS.length]}
                  strokeWidth={p.k === sel.k ? 40 : 30} strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-offsets[i]} transform="rotate(-90 110 110)"
                  style={doAnim ? { animationDelay: `${i * 0.12}s` } : { animation: "none" }}>
                  <title>{`${p.k}: about ${p.pct}%`}</title>
                </circle>
              );
            })}
            <text x="110" y="102" textAnchor="middle" className="pie-n">{sel.pct}%</text>
            <text x="110" y="126" textAnchor="middle" className="pie-l">{sel.k.length > 16 ? sel.k.split(" ")[0] : sel.k}</text>
          </svg>
          <div className="pie-sel">
            <div className="row nowrap" style={{ gap: 10 }}>
              <Spot name={sel.ic} small />
              <div className="stack" style={{ gap: 2, minWidth: 0 }}><strong>{sel.k}</strong><span className={`chip ${READY[sel.ready][1]}`} style={{ alignSelf: "flex-start" }}>{READY[sel.ready][0]} for AI</span></div>
            </div>
            <span className="soft small">About {sel.pct}% of your time · {sel.note}</span>
          </div>
        </div>
        <div className="pie-leg">
          {P.map((p, i) => (
            <button key={p.k} className={`pl-item ${p.k === sel.k ? "on" : ""}`} aria-pressed={p.k === sel.k} onClick={() => set({ mapSel: p.k })}>
              <i style={{ background: COLS[i % COLS.length] }} /><span>{p.k}</span><strong>{p.pct}%</strong>
            </button>
          ))}
        </div>
        <p className="soft small">Time shares are estimates from your answers. They get sharper as you use Mafoh.</p>
      </div>
      <div className="row" style={{ justifyContent: "center" }}>
        <Link className="btn btn-primary" href="/opportunities" style={{ minWidth: "min(100%,340px)" }}>See how AI can fix this</Link>
        <Link className="btn btn-secondary" href="/share/map">Share my map</Link>
        <Link className="btn btn-ghost" href="/home">Home</Link>
      </div>
    </div>
  );
}
