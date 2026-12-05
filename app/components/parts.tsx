import Link from "next/link";
import { Foh, Icon } from "@mafoh/ui";
import { naira } from "@mafoh/shared/format";
import type { LearnerSummary } from "../lib/learner";
import { GuideHint } from "./guide";
import { BADGES } from "@mafoh/engagement/rewards";

/** Rank, XP towards the next rank and badges (phase 2, part 7). `full` lists every badge, earned ones in colour. */
export function XpCard({ s, full = false }: { s: LearnerSummary; full?: boolean }) {
  const pct = Math.min(100, Math.round((s.xp.rank.into / 150) * 100));
  const got = new Set(s.badges.map((b) => b.id));
  const list = full ? Object.entries(BADGES).map(([id, b]) => ({ id, ...b })) : s.badges.slice(-4);
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <div className="row between nowrap"><span className="stack" style={{ gap: 0 }}><span className="over">Your rank</span><strong style={{ fontSize: 18 }}>{s.xp.rank.name}</strong></span><span className="chip mint">{s.xp.total} XP</span></div>
      <div className="track thin mint" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to your next rank"><b style={{ width: `${pct}%` }} /></div>
      <span className="soft small">{s.xp.rank.n < 7 ? `${s.xp.rank.next - s.xp.total} XP to your next rank. Missions with more stars earn more.` : "You reached the top rank."}</span>
      {list.length > 0 && (
        <div className="xp-badges">
          {list.map((b) => (
            <span key={b.id} className={`xp-badge${got.has(b.id) ? "" : " off"}`} title={b.text}>
              <span className="cb-medal" aria-hidden="true"><Icon name="check" size={14} /></span>
              <span className="stack" style={{ gap: 0 }}><strong className="small">{b.title}</strong>{full && <span className="soft small">{got.has(b.id) ? b.text : `To earn: ${b.text.charAt(0).toLowerCase()}${b.text.slice(1)}`}</span>}</span>
            </span>
          ))}
        </div>
      )}
      {!full && !list.length && <span className="soft small">Pass your first mission to earn your first badge.</span>}
    </div>
  );
}

/** Desktop rail and its mobile copy (prototype railHtml). */
export function Rail({ s }: { s: LearnerSummary }) {
  const done = s.levels.reduce((a, l) => a + l.lessons.filter((x) => x.done).length, 0);
  return (
    <>
      <div className="card stack" style={{ background: "var(--lilac-soft)", borderColor: "transparent", alignItems: "center", textAlign: "center" }}>
        <Foh mood="reassuring" size={80} />
        <h3 style={{ fontSize: 18 }}>Mafoh. You&apos;re doing better than you think.</h3>
        <p className="soft small">Every simulator run is practice your business does not pay for.</p>
      </div>
      <div className="card stack">
        <span className="over">So far</span>
        <h3 style={{ fontSize: 20 }}>{done} lessons done</h3>
        <div className="bars" aria-hidden="true">{s.levels.map((l) => <i key={l.code} style={{ height: `${Math.max(6, Math.round((l.lessons.filter((x) => x.done).length / Math.max(1, l.lessons.length)) * 100))}%` }} className={l.lessons.some((x) => x.done) ? "" : "z"} />)}</div>
      </div>
      <XpCard s={s} />
      <Link className="card stack" href="/share/invite" style={{ background: "var(--sun-soft)", borderColor: "transparent", textDecoration: "none" }}>
        <strong>Bring a business owner</strong>
        <span className="soft small">They get {naira(1000)} off. You get free simulator runs.</span>
      </Link>
    </>
  );
}

/** Shows the guide hint when the learner arrived with "Take me there" (spec 10.1). */
export function PageHint({ s, route }: { s: LearnerSummary; route: string }) {
  const i = s.steps.findIndex((x) => x.id === s.guide.hint);
  const step = s.steps[i];
  if (!step || step.done || !step.routes.includes(route)) return null;
  return <GuideHint step={step} n={i + 1} />;
}

export function Locked({ title, text, href, cta = "See the Business plan" }: { title: string; text: string; href: string; cta?: string }) {
  return (
    <div className="card stack" style={{ alignItems: "flex-start" }}>
      <Icon name="lock" size={28} />
      <h2 style={{ fontSize: 24 }}>{title}</h2>
      <p className="soft">{text}</p>
      <Link className="btn btn-primary" href={href}>{cta}</Link>
    </div>
  );
}

const HABIT_CHIP: Record<string, string> = { Choose: "sun", Tell: "lilac", Check: "mint", Care: "coral" };
export function HabitChip({ habit }: { habit: string | null | undefined }) {
  if (!habit) return null;
  return <span className={`chip ${HABIT_CHIP[habit] ?? "line"}`} title={{ Choose: "Decide what to hand to AI", Tell: "Describe the task clearly", Check: "Check what comes back", Care: "Use AI responsibly" }[habit] ?? ""}>{habit}</span>;
}

export function LevelSummary({ l }: { l: LearnerSummary["levels"][number] }) {
  if (l.comingSoon) {
    return (
      <div className="card row between nowrap" style={{ opacity: 0.75 }}>
        <span className="stack" style={{ gap: 0 }}><strong>Level {l.n}: {l.name}</strong><span className="soft small">Coming soon, included in your plan</span></span>
        <Icon name="clock" size={22} />
      </div>
    );
  }
  const done = l.lessons.filter((x) => x.done).length;
  return (
    <Link className="card stack" href={`/level/${l.code}`} style={{ gap: 8, textDecoration: "none", padding: 16 }}>
      <div className="row between nowrap">
        <strong>Level {l.n}: {l.name}</strong>
        {l.passed ? <span className="chip mint"><Icon name="check" /> Certificate</span> : <span className="soft small">{done} of {l.lessons.length}</span>}
      </div>
      <div className="track thin mint"><b style={{ width: `${l.passed ? 100 : Math.round((done / l.lessons.length) * 100)}%` }} /></div>
    </Link>
  );
}

