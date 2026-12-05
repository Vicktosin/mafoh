"use client";
/**
 * The learner-held phone for Level 1 and 2 missions (phase 2, part 4). Unlike PhonePlayer there is no agent finger:
 * the learner taps the apps. It reuses the home screen, icons and status bar through PhoneCtx, and adds the screens
 * missions need: an app frame, chat bubbles, the Ask AI app, notification banners and the score card in the Mafoh app.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PhoneCtx, AppIcon, StatusBar, type PhoneCtxValue, type PhoneBusiness } from "./pieces";
import { HomeScreen } from "./screens";
import { appInfo, appKey, type ScreenAppId } from "./apps";
import type { AppId } from "@mafoh/simulation/types";
import { Foh } from "../foh";
import { StarFill, playSound } from "../celebrate";

export interface Banner { app: string; who?: string; text: string; tone?: "good" | "gentle" }

export function MissionPhone({ biz, app, onApp, label, banner, onBanner, badges, overlay, children }: {
  biz: PhoneBusiness; app: AppId | null; onApp: (id: AppId | null) => void; label: string;
  banner?: Banner | null; onBanner?: () => void; badges?: Partial<Record<string, number>>; overlay?: ReactNode; children?: ReactNode;
}) {
  const [lowData] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("lowdata"));
  const ctx = useMemo<PhoneCtxValue>(() => ({
    biz, agentName: "You", typing: null, lowData, nCount: 0,
    act: (v: string) => {
      if (v === "home") onApp(null);
      else if (v === "back") onApp(null);
      else if (v.startsWith("open:")) onApp(v.slice(5) as AppId);
    },
  }), [biz, lowData, onApp]);
  return (
    <PhoneCtx.Provider value={ctx}>
      <section className="stack" style={{ gap: 10 }} aria-label="Your phone">
        <div className="pl-cap" aria-live="polite">{label}</div>
        <div className="pl-wrap">
          <div className="phone lp-phone">
            <div className="ph-screen">
              {app ? children : <HomeScreen badges={badges ?? null} />}
              {overlay}
              {banner && (
                <button type="button" key={banner.text} className={`ph-notif lp-banner ${banner.tone ?? ""}`} onClick={onBanner} aria-label={`${banner.app}: ${banner.text}`}>
                  <span className="pn-row"><AppIcon id={appKey(banner.app)} cls="pn-ic" /><span className="pn-app">{banner.app}</span><span className="pn-now">now</span></span>
                  {banner.who && <strong>{banner.who}</strong>}
                  <span>{banner.text}</span>
                </button>
              )}
            </div>
            <div className="ph-island" />
            <button type="button" className="ph-home" onClick={() => onApp(null)} aria-label="Home" />
          </div>
        </div>
      </section>
    </PhoneCtx.Provider>
  );
}

/** A plain app frame: status bar, coloured header with back, a scrolling body and an optional footer. */
export function AppFrame({ id, title, sub, onBack, children, foot, tone }: { id: ScreenAppId; title?: string; sub?: string; onBack?: () => void; children: ReactNode; foot?: ReactNode; tone?: "light" }) {
  const a = appInfo(id);
  return (
    <div className={`app lp-app${tone === "light" ? " light" : ""}`}>
      <div className="lp-head" style={{ background: a.bg }}>
        <StatusBar dark />
        <div className="lp-bar">
          {onBack && <button type="button" className="chev lt" onClick={onBack} aria-label="Back">‹</button>}
          <AppIcon id={id} cls="lp-ic" />
          <span className="lp-title"><strong>{title ?? a.name}</strong>{sub && <span>{sub}</span>}</span>
        </div>
      </div>
      <div className="ph-body lp-body">{children}</div>
      {foot && <div className="lp-foot">{foot}</div>}
    </div>
  );
}

export const Bubble = ({ side, who, children }: { side: "in" | "out"; who?: string; children: ReactNode }) => (
  <div className={`mb ${side}`}>{who && <b>{who}</b>}{children}</div>
);

const isStill = () => typeof document === "undefined" || document.documentElement.classList.contains("lowdata") || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Text that appears word by word, like Ask AI writing. Give it a new key for new text. Low data shows it at once. */
export function WordByWord({ text, onDone, speed = 70 }: { text: string; onDone?: () => void; speed?: number }) {
  const ws = useMemo(() => text.split(/(s+)/), [text]);
  const [n, setN] = useState(() => (isStill() ? ws.length : 0));
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    let i = 0;
    const t = setInterval(() => {
      i += 2;
      setN(i);
      if (i >= ws.length) { clearInterval(t); done.current?.(); }
    }, isStill() ? 1 : speed);
    return () => clearInterval(t);
  }, [ws, speed]);
  return <>{ws.slice(0, n).join("")}{n < ws.length && <span className="lp-caret" aria-hidden="true" />}</>;
}

/** Plays the consequences of a try as banners, one every 3 seconds (human pace), with a skip. */
export function useConsequences(items: Banner[] | null, onEnd: () => void) {
  const [cur, setCur] = useState<{ items: Banner[] | null; i: number }>({ items: null, i: 0 });
  if (cur.items !== items) setCur({ items, i: 0 });
  const end = useRef(onEnd);
  const ended = useRef(false);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    if (!items) return;
    ended.current = false;
    const finish = () => { if (!ended.current) { ended.current = true; end.current(); } };
    if (!items.length) { const t = setTimeout(finish, 0); return () => clearTimeout(t); }
    playSound("pop");
    let k = 0;
    const t = setInterval(() => {
      k++;
      if (k >= items.length) { clearInterval(t); setTimeout(finish, 400); return; }
      setCur({ items, i: k });
      playSound("pop");
    }, 3000);
    return () => clearInterval(t);
  }, [items]);
  if (!items || cur.items !== items || cur.i >= items.length) return null;
  return { banner: items[cur.i], skip: () => { setCur({ items, i: items.length }); if (!ended.current) { ended.current = true; end.current(); } } };
}

export interface ScoreInfo {
  stars: 0 | 1 | 2 | 3; passed: boolean; headline: string; wentWell: string; improve: string | null; warning: string | null;
  stats: [string, string][]; hint: string | null; showMe: boolean; tries: number;
}

/** The score card, shown inside the Mafoh app. What went well always comes first. */
export function ScoreCard({ r, title, showMeSteps, onRetry, onNext, nextLabel, onShowMe, shown }: {
  r: ScoreInfo; title: string; showMeSteps: string[]; onRetry: () => void; onNext?: () => void; nextLabel?: string; onShowMe: () => void; shown: boolean;
}) {
  return (
    <AppFrame id="mafoh" title="Mafoh" sub={title} tone="light">
      <div className="lp-score">
        <Foh mood={r.passed ? "cheering" : "reassuring"} size={72} />
        <StarFill stars={r.stars} size={30} />
        <strong className="lp-head1">{r.headline}</strong>
        <p className="lp-good"><b>What went well</b>{r.wentWell}</p>
        {r.improve && <p className="lp-imp"><b>One thing to try</b>{r.improve}</p>}
        {r.warning && <p className="lp-warn"><b>Keep it private</b>{r.warning}</p>}
        {r.stats.length > 0 && <div className="lp-stats">{r.stats.map(([k, v]) => <span key={k}><small>{k}</small><strong>{v}</strong></span>)}</div>}
        {r.hint && !shown && <div className="lp-hint"><Foh mood="reassuring" size={34} /><span><b>Foh&apos;s tip</b>{r.hint}</span></div>}
        {shown && <div className="lp-hint"><Foh mood="cheering" size={34} /><span><b>Here&apos;s how</b>{showMeSteps.map((s, i) => <span key={i} className="lp-step">{i + 1}. {s}</span>)}<span className="lp-step">Now try it this way. Your next try counts as a pass.</span></span></div>}
        <div className="lp-actions">
          {r.showMe && !shown && <button type="button" className="lp-btn ghost" onClick={onShowMe}>Show me how</button>}
          <button type="button" className={`lp-btn${r.passed ? " ghost" : ""}`} onClick={onRetry}>{r.passed ? "Play again" : "Try again"}</button>
          {r.passed && onNext && <button type="button" className="lp-btn" onClick={onNext}>{nextLabel ?? "Next"}</button>}
        </div>
      </div>
    </AppFrame>
  );
}
