"use client";
/**
 * Choose your level: after the simulated preview and before the payment wall. Mafoh recommends a level from the
 * Check-up, explains each one, and the owner picks. Each level has its own price; all three together cost less.
 * Level 4 is not released yet, so it shows as unavailable.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Foh, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { LEVELS, type LevelCode } from "@mafoh/learning/curriculum";
import { money, type Currency } from "@mafoh/shared/format";
import { bizNameOf, useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { payInfoAction } from "../actions/pay";

type Info = Awaited<ReturnType<typeof payInfoAction>>;
type Choice = "L1" | "L2" | "BL3" | "all";
const SOLD: ("L1" | "L2" | "BL3")[] = ["L1", "L2", "BL3"];

/** Recommended level from the Check-up: how much the owner already uses AI. */
function recommend(ai: number | undefined): { code: "L1" | "L2" | "BL3"; why: string } {
  if (ai === 2) return { code: "BL3", why: "You use AI every day, so you can go straight to putting agents to work in your business." };
  if (ai === 1) return { code: "L2", why: "You already use AI sometimes. Next is learning to build agents that do the work for you." };
  return { code: "L1", why: "You're new to AI tools, so start with the basics. You'll be using AI confidently within a week." };
}

const FOR: Record<"L1" | "L2" | "BL3", string> = {
  L1: "Best if you're new to AI",
  L2: "Best if you already use AI tools sometimes",
  BL3: "Best if you use AI often and want agents working in your business",
};

export default function Levels() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  const [info, setInfo] = useState<Info | null>(null);
  const [cur, setCur] = useState<Currency | null>(null);
  useEffect(() => { payInfoAction().then(setInfo).catch(() => {}); track("levels_viewed", {}); }, []);
  const rec = recommend(s.answers.ai);
  const [pick, setPick] = useState<Choice | null>(null);

  if (!ready || !info) return <div className="ob"><div className="skel" style={{ height: 520, marginTop: 60 }} /></div>;
  if (info.paid) return (
    <div className="ob"><div className="row between"><Logo /></div><div className="spacer" />
      <h1 style={{ fontSize: 28 }}>You already have every level</h1><p className="soft">Everything is unlocked. Enjoy.</p>
      <Link className="btn btn-primary btn-block" href="/home">Go home</Link><div className="spacer" /></div>
  );

  const currency: Currency = cur ?? info.currency;
  const priceOf = (c: Choice) => {
    const P = c === "all" ? (currency === "USD" && info.prices.USD) || info.prices.NGN : (currency === "USD" && info.levels[c].USD) || info.levels[c].NGN;
    const inCur = c === "all" ? (currency === "USD" && info.prices.USD ? "USD" : "NGN") : (currency === "USD" && info.levels[c].USD ? "USD" : "NGN");
    return P ? { text: money(P.full, inCur), amount: P.full, cur: inCur } : null;
  };
  const sumSeparate = SOLD.reduce((t, c) => t + (priceOf(c)?.amount ?? 0), 0);
  const all = priceOf("all");
  const save = all && SOLD.every((c) => priceOf(c)?.cur === all.cur) ? sumSeparate - all.amount : 0;
  const owned = new Set<string>(info.owned);
  // Default: the level chosen before, else the recommendation, skipping any level already bought.
  const chosen: Choice = pick ?? ([s.level, rec.code, ...SOLD, "all"] as (Choice | "L4" | null)[]).find((c): c is Choice => !!c && c !== "L4" && !owned.has(c)) ?? "all";

  const go = () => {
    set({ level: chosen });
    track("level_chosen", { level: chosen, recommended: rec.code });
    router.push(`/pay?level=${chosen}`);
  };

  const card = (c: Choice, title: string, body: React.ReactNode, extra?: React.ReactNode) => {
    const has = c !== "all" && owned.has(c);
    const p = priceOf(c);
    return (
      <button key={c} type="button" className={`opp lvl pickable${chosen === c ? " picked" : ""}`} aria-pressed={chosen === c} disabled={has} onClick={() => setPick(c)}>
        <div className="row between nowrap" style={{ alignItems: "flex-start", gap: 10 }}>
          <span className="stack" style={{ gap: 4, minWidth: 0 }}>
            <span className="row" style={{ gap: 6 }}>
              {c === rec.code && <span className="chip coral">Recommended for you</span>}
              {c === "all" && <span className="chip mint">Best value</span>}
              {has && <span className="chip mint">You have this</span>}
            </span>
            <strong style={{ fontSize: 19, lineHeight: 1.25 }}>{title}</strong>
          </span>
          <span className="lvl-price">{p ? p.text : ""}</span>
        </div>
        {body}
        {extra}
      </button>
    );
  };

  return (
    <div className="ob">
      <div className="row between"><Logo /><BackLink href="/preview/day" /></div>
      <span className="over coral">Choose your level</span>
      <h1 style={{ fontSize: 30 }}>Where should {bizNameOf(s)} start?</h1>
      <div className="feedback" style={{ alignItems: "flex-start" }}>
        <Foh mood="cheering" size={48} />
        <span><strong>We recommend Level {LEVELS[rec.code].n}: {LEVELS[rec.code].short}.</strong> {rec.why} You can choose any level.</span>
      </div>
      {(info.prices.USD || SOLD.some((c) => info.levels[c].USD)) && (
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
              <span className="row nowrap" style={{ alignItems: "flex-start", gap: 8 }}><Check /><span><strong>You will be able to:</strong> {L.canDo}.</span></span>
              <span className="row nowrap" style={{ alignItems: "flex-start", gap: 8 }}><Check /><span><strong>Practice:</strong> {L.practice}.</span></span>
              <span className="soft small">{L.lessons.length} lessons · about {L.hours} hours · certificate: {L.cert}</span>
            </span>
          ));
        })}
        {card("all", "All three levels", (
          <span className="stack" style={{ gap: 6 }}>
            <span className="soft">Levels 1, 2 and 3, the agent builder, your Toolkit and all three certificates. Level 4 is included free when it is released.</span>
            {save > 0 && all && <span className="chip sun" style={{ alignSelf: "flex-start", whiteSpace: "normal" }}>Save {money(save, all.cur)} compared with buying each level</span>}
            {info.prices.NGN.inst != null && <span className="soft small">Can be paid in {info.instParts} instalments.</span>}
          </span>
        ))}
        <div className="opp lvl off" aria-disabled="true">
          <span className="chip" style={{ alignSelf: "flex-start" }}>Currently unavailable</span>
          <strong style={{ fontSize: 19 }}>Level 4: {LEVELS.L4.name}</strong>
          <span className="soft small">{LEVELS.L4.canDo}. Coming soon.</span>
        </div>
      </div>
      <p className="soft small">You pay once for what you choose, not for time, so pausing never costs you. You can add other levels later.</p>
      <div className="spacer" />
      <button className="btn btn-primary btn-block" onClick={go}>
        Continue with {chosen === "all" ? "all three levels" : `Level ${LEVELS[chosen as LevelCode].n}`}{priceOf(chosen) ? ` · ${priceOf(chosen)!.text}` : ""}
      </button>
      <Link className="btn btn-ghost btn-block" href="/curriculum">See every lesson in detail</Link>
    </div>
  );
}
