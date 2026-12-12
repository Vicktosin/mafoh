import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { ThemeButton } from "@mafoh/ui/prefs";
import { HABITS, LEVELS, LEVEL_ORDER, type Habit } from "@mafoh/learning/curriculum";
import { getPrice } from "@mafoh/billing/server";
import { naira, usd } from "@mafoh/shared/format";
import { CurriculumTracker, LevelDetails, CtaLink } from "./client";

export const metadata: Metadata = {
  title: "What you will learn · Mafoh",
  description: "Four levels, from using AI yourself to running your business with a team of AI agents. Short videos, questions from each video, and practice on your own business in a safe simulator.",
  openGraph: { title: "What you will learn with Mafoh", description: "From AI basics to your own AI agent team. Practice every lesson on your own business, safely." },
};

const HABIT_CHIP: Record<string, string> = { Choose: "sun", Tell: "lilac", Check: "mint", Care: "coral" };

async function Price() {
  const p = await getPrice("biz").catch(() => null);
  return <>{naira((p?.amountKobo ?? 4_500_000) / 100)}{p?.amountUsdCents ? ` (${usd(p.amountUsdCents / 100)} outside Nigeria)` : ""}</>;
}

/** Public curriculum page (phase 2, part 6). No login. Video briefs and search terms are never shown here. */
export default function Curriculum() {
  return (
    <div className="ob wide" style={{ maxWidth: 900 }}>
      <CurriculumTracker />
      <div className="row between"><Logo /><span className="row"><ThemeButton /><Link className="btn btn-ghost btn-sm" href="/login">Log in</Link></span></div>
      <div className="stack" style={{ gap: 8 }}>
        <span className="over coral">The Mafoh curriculum</span>
        <h1 style={{ fontSize: 40 }}>What you will learn</h1>
        <p className="soft" style={{ fontSize: 17, maxWidth: "52ch" }}>Four levels, one clear step up each time: use AI yourself, build small agents, build full agents for your business, then run your business with a team of agents.</p>
      </div>

      <div className="card stack" style={{ gap: 12 }}>
        <strong style={{ fontSize: 18 }}>How every lesson works</strong>
        <div className="sims">
          {[["1", "Watch a short video", "5 to 12 minutes, hand-picked from trusted experts on YouTube"], ["2", "Answer questions from it", "Each question points to the moment in the video"], ["3", "Practise on your own business", "A mission in the simulator, with your products and prices"]].map(([n, t, d]) => (
            <div key={n} className="row nowrap" style={{ alignItems: "flex-start", gap: 10 }}>
              <span className="gd-jn" aria-hidden="true">{n}</span>
              <span className="stack" style={{ gap: 2 }}><strong>{t}</strong><span className="soft small">{d}</span></span>
            </div>
          ))}
        </div>
      </div>

      <div className="stack" style={{ gap: 8 }}>
        <strong>The four habits of good AI use, in every level</strong>
        <div className="row">{(Object.keys(HABITS) as Habit[]).map((h) => <span key={h} className={`chip ${HABIT_CHIP[h]}`} title={HABITS[h]}>{h}: {HABITS[h].toLowerCase()}</span>)}</div>
      </div>

      {LEVEL_ORDER.map((code) => {
        const L = LEVELS[code];
        const soon = !!L.draft;
        return (
          <section key={code} id={`level-${L.n}`} className="card stack" style={{ gap: 10, scrollMarginTop: 16 }}>
            <div className="row between" style={{ alignItems: "flex-start" }}>
              <span className="stack" style={{ gap: 2 }}>
                <span className="over coral">Level {L.n}</span>
                <h2 style={{ fontSize: 24 }}>{L.name}</h2>
              </span>
              {soon ? <span className="chip line">Coming soon, included in the Business plan</span> : <span className="chip mint">{L.lessons.length} lessons · about {L.hours} hours</span>}
            </div>
            <p><strong>By the end you can:</strong> {L.canDo}.</p>
            <p className="soft small"><Icon name="labs" size={14} /> {L.practice}</p>
            <div className="row">{[...new Set(L.lessons.map((l) => l.habit))].filter((h) => h !== "All four").map((h) => <span key={h} className={`chip ${HABIT_CHIP[h] ?? "line"}`}>{h}</span>)}</div>
            <LevelDetails level={code} count={L.lessons.length}>
              <ol className="stack" style={{ gap: 10, margin: "10px 0 0", paddingLeft: 22 }}>
                {L.lessons.map((l) => (
                  <li key={l.mission}>
                    <strong>{l.t}</strong> {l.habit !== "All four" && <span className={`chip ${HABIT_CHIP[l.habit]}`} style={{ padding: "2px 8px", fontSize: 11 }}>{l.habit}</span>}
                    <span className="soft small" style={{ display: "block" }}>{l.outcome}</span>
                    <span className="small" style={{ display: "block" }}><strong>Practice:</strong> {l.missionLine}</span>
                  </li>
                ))}
              </ol>
            </LevelDetails>
          </section>
        );
      })}

      <div className="card deep stack" style={{ gap: 12, alignItems: "flex-start" }}>
        <Foh mood="cheering" size={80} />
        <h2 style={{ fontSize: 26, color: "#fff" }}>Start with your free AI Business Check-up</h2>
        <p className="soft">See where AI fits in your business in about 5 minutes. Free, no card needed.</p>
        <p style={{ color: "#fff" }}>Business plan: <strong><Suspense fallback={naira(45000)}><Price /></Suspense></strong>, all four levels and every agent, or 3 instalments. Level 4 included when it is released.</p>
        <CtaLink where="bottom" />
      </div>
    </div>
  );
}
