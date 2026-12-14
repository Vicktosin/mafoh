"use client";
/**
 * Choose your level, careers: after the simulated preview and before the payment wall. Levels 1 and 2 are shared with
 * business owners; Level 3 is career Level 3 (AI in your job). All three together cost less. Level 4 is not out yet.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Foh, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { LEVELS } from "@mafoh/learning/curriculum";
import { money, type Currency } from "@mafoh/shared/format";
import { recommendCareerLevel } from "@mafoh/career/map";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { payInfoAction } from "../../actions/pay";

type Info = Awaited<ReturnType<typeof payInfoAction>>;
type One = "L1" | "L2" | "CL3";
type Choice = One | "career";
const SOLD: One[] = ["L1", "L2", "CL3"];
const FOR: Record<One, string> = {
  L1: "Best if you're new to AI",
  L2: "Best if you already use AI tools sometimes",
  CL3: "Best if you use AI often and want agents doing parts of your job",
};

export default function CareerLevels() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  const [info, setInfo] = useState<Info | null>(null);
  const [cur, setCur] = useState<Currency | null>(null);
  const [pick, setPick] = useState<Choice | null>(null);
  useEffect(() => { payInfoAction().then(setInfo).catch(() => {}); track("levels_viewed", {}); }, []);
  if (!ready || !info) return <div className="ob"><div className="skel" style={{ height: 520, marginTop: 60 }} /></div>;
  if (info.careerDone) return (
    <div className="ob"><div className="row between"><Logo /></div><div className="spacer" />
      <h1 style={{ fontSize: 28 }}>You already have every career level</h1><p className="soft">Everything is unlocked. Enjoy.</p>
      <Link className="btn btn-primary btn-block" href="/home">Go home</Link><div className="spacer" /></div>
  );

  const rec = recommendCareerLevel(s.career);
  const currency: Currency = cur ?? info.currency;
  const priceOf = (c: Choice) => {
    const P = c === "career" ? (currency === "USD" && info.career.USD) || info.career.NGN : (currency === "USD" && info.levels[c].USD) || info.levels[c].NGN;
    const inCur = (c === "career" ? currency === "USD" && info.career.USD : currency === "USD" && info.levels[c].USD) ? "USD" : "NGN";
    return P ? { text: money(P.full, inCur), amount: P.full, cur: inCur } : null;
  };
  const all = priceOf("career");
  const save = all && SOLD.every((c) => priceOf(c)?.cur === all.cur) ? SOLD.reduce((t, c) => t + (priceOf(c)?.amount ?? 0), 0) - all.amount : 0;
  const owned = new Set<string>(info.owned);
  const prev = s.level === "L1" || s.level === "L2" || s.level === "CL3" || s.level === "career" ? s.level : null;
  const chosen: Choice = pick ?? ([prev, rec.code, ...SOLD, "career"] as (Choice | null)[]).find((c): c is Choice => !!c && !(c !== "career" && owned.has(c))) ?? "career";

  const go = () => {
    set({ level: chosen, track: "career" });
    track("level_chosen", { level: chosen, recommended: rec.code });
    router.push(`/pay?level=${chosen}`);
  };

  const card = (c: Choice, title: string, body: React.ReactNode) => {
    const has = c !== "career" && owned.has(c);
    const p = priceOf(c);
    return (
      <button key={c} type="button" className={`opp lvl pickable${chosen === c ? " picked" : ""}`} aria-pressed={chosen === c} disabled={has} onClick={() => setPick(c)}>
        <div className="row between nowrap" style={{ alignItems: "flex-start", gap: 10 }}>
          <span className="stack" style={{ gap: 4, minWidth: 0 }}>
            <span className="row" style={{ gap: 6 }}>
              {c === rec.code && <span className="chip coral">Recommended for you</span>}
              {c === "career" && <span className="chip mint">Best value</span>}
              {has && <span className="chip mint">You have this</span>}
            </span>
            <strong style={{ fontSize: 19, lineHeight: 1.25 }}>{title}</strong>
          </span>
          <span className="lvl-price">{p ? p.text : ""}</span>
        </div>
        {body}
      </button>
    );
  };

  return (
    <div className="ob">
      <div className="row between"><Logo /><BackLink href={`/career/preview/${s.careerPick ?? "inbox"}`} /></div>
      <span className="over coral">Choose your level</span>
      <h1 style={{ fontSize: 30 }}>Where should you start?</h1>
      <div className="feedback" style={{ alignItems: "flex-start" }}>
        <Foh mood="cheering" size={48} />
        <span><strong>We recommend Level {LEVELS[rec.code].n}: {LEVELS[rec.code].short}.</strong> {rec.why} You can choose any level.</span>
      </div>
      {(info.career.USD || SOLD.some((c) => info.levels[c].USD)) && (
        <div className="seg" role="group" aria-label="Currency" style={{ alignSelf: "flex-start" }}>
          <button aria-pressed={currency === "NGN"} onClick={() => setCur("NGN")}>Naira (₦)</button>
          <button aria-pressed={currency === "USD"} onClick={() => setCur("USD")}>US dollars ($)</button>
        </div>
      )}
      <div className="stack" style={{ gap: 12 }}>
        {SOLD.map((c) => {
          const L = LEVELS[c];
          return card(c, `Level ${L.n}: ${L.name}`, (
            <span className="stack" style={{ gap: 8 }}>
              <span className="soft small" style={{ fontWeight: 700 }}>{FOR[c]}</span>
              <span className="row nowrap" style={{ alignItems: "flex-start", gap: 8 }}><Check /><span><strong>You will be able to:</strong> {c === "L1" ? "use AI tools confidently for everyday work, write clear prompts, spot AI mistakes and protect your employer's data" : L.canDo}.</span></span>
              <span className="row nowrap" style={{ alignItems: "flex-start", gap: 8 }}><Check /><span><strong>Practice:</strong> {L.practice}.</span></span>
              <span className="soft small">{L.lessons.length} lessons · about {L.hours} hours · certificate for your CV: {L.cert}</span>
            </span>
          ));
        })}
        {card("career", "All three levels", (
          <span className="stack" style={{ gap: 6 }}>
            <span className="soft">Levels 1, 2 and career Level 3, every career simulator, your Toolkit and three certificates for your CV.</span>
            {save > 0 && all && <span className="chip sun" style={{ alignSelf: "flex-start", whiteSpace: "normal" }}>Save {money(save, all.cur)} compared with buying each level</span>}
          </span>
        ))}
        <div className="opp lvl off" aria-disabled="true">
          <span className="chip" style={{ alignSelf: "flex-start" }}>Currently unavailable</span>
          <strong style={{ fontSize: 19 }}>Level 4: Lead with AI at work</strong>
          <span className="soft small">Run a team of agents across your whole role, measure the results and show your employer. Coming soon.</span>
        </div>
      </div>
      <p className="soft small">You pay once for what you choose, not for time, so pausing never costs you. You can add other levels later.</p>
      <div className="spacer" />
      <button className="btn btn-primary btn-block" onClick={go}>
        Continue with {chosen === "career" ? "all three levels" : `Level ${LEVELS[chosen].n}`}{priceOf(chosen) ? ` · ${priceOf(chosen)!.text}` : ""}
      </button>
      <Link className="btn btn-ghost btn-block" href="/curriculum">See every lesson in detail</Link>
    </div>
  );
}
