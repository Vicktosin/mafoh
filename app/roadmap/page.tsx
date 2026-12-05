import Link from "next/link";
import { Suspense } from "react";
import { Icon, Spot } from "@mafoh/ui";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { learnerSummary } from "../lib/learner";
import { Rail, PageHint, LevelSummary } from "../components/parts";

const MODS: [string, string][] = [["BizMap", "Business Map"], ["Safe", "Safe AI"], ["Customers", "Customers"], ["Marketing", "Marketing"], ["Sales", "Sales and prices"], ["Week", "Your week"]];

async function Inner() {
  const s = await learnerSummary();
  const bl3 = s.levels.find((l) => l.code === "BL3");
  return (
    <Shell active="roadmap" rail={<Rail s={s} />}>
      <PageHint s={s} route="roadmap" />
      <h1 style={{ fontSize: 28 }}>Your roadmap</h1>
      <p className="soft">Every level stands on its own and earns its own certificate. Stop wherever your goal ends.</p>
      {bl3 && (
        <div className="roadmap">
          {MODS.map(([ic, n]) => {
            const ls = bl3.lessons.filter((x) => x.module === n);
            const st = ls.length && ls.every((x) => x.done) ? "done" : ls.some((x) => x.done) ? "now" : "";
            return (
              <Link key={n} className={`mod ${st}`} href="/level/BL3">
                <Spot name={ic} />
                <strong>{n}</strong>
                <span className="small" style={{ fontWeight: 600, color: st === "done" ? "var(--mint-ink)" : st === "now" ? "var(--coral)" : "var(--fg-soft)" }}>{st === "done" ? "Done" : st === "now" ? "In progress" : "Business Level 3"}</span>
              </Link>
            );
          })}
        </div>
      )}
      <div className="stack" style={{ gap: 10 }}>{s.levels.map((l) => <LevelSummary key={l.code} l={l} />)}</div>
      <div className="card row between nowrap" style={{ opacity: 0.7 }}><span className="stack" style={{ gap: 0 }}><strong>Level 4 · Business capstone</strong><span className="soft small">Included in your plan when it is released</span></span><Icon name="clock" size={22} /></div>
    </Shell>
  );
}

export default function Roadmap() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
