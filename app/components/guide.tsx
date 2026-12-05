"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@mafoh/ui";
import type { GuideStep } from "../lib/learner";
import { setGuideAction } from "../actions/app";

interface G { seen: boolean; toured: boolean; hidden: boolean; hint: string | null }

const JOURNEY: [string, string][] = [
  ["Learn", "Short video lessons on your Roadmap, with questions from each video. Level by level."],
  ["Build", "In Simulators, build your own AI agents for your business: chats, sales, marketing, bookings and more."],
  ["Watch it work", "Give each agent a task. Your phone opens and you watch it work on your business, then see the results."],
  ["Prove it", "Pass each level's challenge to earn a certificate and unlock the next level."],
  ["Go live", "Finish every level and take the agents you built into your real business."],
];
const TOUR: { sel: string; t: string; d: string }[] = [
  { sel: ".gd-card,.gd-mini", t: "Your guide", d: "This always shows your next step. Follow it and you will never wonder what to do." },
  { sel: "[data-nav=home]", t: "Home", d: "Your starting point: your guide, your next lesson and your progress." },
  { sel: "[data-nav=roadmap]", t: "Roadmap", d: "Your learning path, level by level. Each lesson is a short video with questions from it. Each level ends with a challenge and a certificate." },
  { sel: "[data-nav=labs]", t: "Simulators", d: "Where you build AI agents for your business, give them tasks and watch them work." },
  { sel: "[data-nav=toolkit]", t: "Toolkit", d: "Prompts, guides and certificates you have earned. Copy them and use them every day." },
  { sel: "[data-nav=profile]", t: "Profile", d: "Your plan, your business details, your certificates and settings like low-data mode. You can replay this tour from here." },
  { sel: ".ph-fab", t: "Your phone", d: "Every agent you build works here. Tap it any time to see what your agents did and the results: messages, orders, likes and money in." },
];

/** Visible element for a selector (bottom tabs on phones, side panel on desktop). */
const target = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getClientRects().length && (e.offsetParent !== null || getComputedStyle(e).position === "fixed"));

export function Tour({ onEnd }: { onEnd: () => void }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<{ r: DOMRect } | null>(null);
  useEffect(() => {
    const el = target(TOUR[i].sel);
    if (!el) {
      // Skip spotlights whose target is not on screen (for example the Phone button on some pages).
      const t = setTimeout(() => { const k = TOUR.findIndex((s, j) => j > i && target(s.sel)); if (k < 0) onEnd(); else setI(k); }, 0);
      return () => clearTimeout(t);
    }
    el.scrollIntoView({ block: "center" });
    const measure = () => setBox({ r: el.getBoundingClientRect() });
    const t = setTimeout(measure, 60);
    window.addEventListener("resize", measure);
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); };
  }, [i, onEnd]);
  if (!box) return null;
  const r = box.r, pad = 6, vw = innerWidth, vh = innerHeight;
  const w = Math.min(320, vw - 24), left = Math.max(12, Math.min(vw - w - 12, r.left + r.width / 2 - w / 2));
  const below = r.bottom + 200 < vh || r.top < vh / 2;
  const s = TOUR[i];
  return (
    <>
      <div className="gt-click" />
      <div className="gt-hole" style={{ left: r.left - pad, top: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 }} />
      <div className="gt-tip" role="dialog" aria-live="polite" style={{ left, width: w, ...(below ? { top: Math.min(vh - 190, r.bottom + 14) } : { bottom: vh - r.top + 14 }) }}>
        <span className="over coral">{i + 1} of {TOUR.length}</span>
        <strong>{s.t}</strong>
        <p>{s.d}</p>
        <div className="row between nowrap">
          <button className="gt-skip" onClick={onEnd}>Skip tour</button>
          <span className="row nowrap" style={{ gap: 6 }}>
            {i > 0 && <button className="btn btn-ghost btn-sm" onClick={() => { setBox(null); setI(i - 1); }}>Back</button>}
            <button className="btn btn-primary btn-sm" onClick={() => { if (i >= TOUR.length - 1) onEnd(); else { setBox(null); setI(i + 1); } }}>{i === TOUR.length - 1 ? "Finish" : "Next"}</button>
          </span>
        </div>
      </div>
    </>
  );
}

export function Journey({ onTour, onClose }: { onTour: () => void; onClose: () => void }) {
  return (
    <div className="gd-ovl" role="dialog" aria-modal="true" aria-label="Your journey">
      <div className="gd-sheet stack" style={{ gap: 14 }}>
        <span className="over coral">Welcome to Mafoh</span>
        <h2 style={{ fontSize: 26 }}>Here is your journey</h2>
        <p className="soft">Everything happens on your business, safely, before anything touches your real business.</p>
        <ol className="gd-journey">{JOURNEY.map(([t, d], i) => <li key={t}><span className="gd-jn">{i + 1}</span><span className="stack" style={{ gap: 2 }}><strong>{t}</strong><span className="soft small">{d}</span></span></li>)}</ol>
        <button className="btn btn-primary btn-block" onClick={onTour}>Show me around</button>
        <button className="btn btn-ghost btn-block" onClick={onClose}>Skip for now</button>
      </div>
    </div>
  );
}

/** Your guide card on Home (spec 10.1), plus the first-visit journey and the tour. */
export function GuideCard({ steps, guide, autoJourney }: { steps: GuideStep[]; guide: G; autoJourney: boolean }) {
  const router = useRouter();
  const [g, setG] = useState(guide);
  const [journey, setJourney] = useState(false);
  const [tour, setTour] = useState(false);
  useEffect(() => {
    if (!autoJourney || guide.seen) return;
    const t = setTimeout(() => setJourney(true), 400);
    return () => clearTimeout(t);
  }, [autoJourney, guide.seen]);
  const save = (p: Partial<G>) => { setG((x) => ({ ...x, ...p })); setGuideAction(p); };
  const done = steps.filter((s) => s.done || (s.id === "tour" && g.toured)).length;
  const nx = steps.find((s) => !(s.done || (s.id === "tour" && g.toured)));
  const go = (s: GuideStep) => {
    if (s.go === "tour") { setJourney(false); setTour(true); return; }
    save({ hint: s.id });
    router.push(s.go);
  };
  const endTour = () => { setTour(false); save({ toured: true, seen: true, hidden: false }); };

  return (
    <>
      {g.hidden ? (
        <button className="gd-mini" onClick={() => save({ hidden: false })}><Icon name="check" /> Your guide · {done} of {steps.length} done</button>
      ) : (
        <section className="card gd-card stack" style={{ gap: 12 }}>
          <div className="row between nowrap"><span className="over coral">Your guide</span><button className="gd-x" onClick={() => save({ hidden: true })} aria-label="Hide guide">Hide</button></div>
          <h2 style={{ fontSize: 21 }}>{nx ? `Do this next: ${nx.t}` : "You have done it all"}</h2>
          <div className="gd-bar"><i style={{ width: `${Math.round((done / steps.length) * 100)}%` }} /></div>
          <span className="soft small">{done} of {steps.length} steps done</span>
          <ol className="gd-list">
            {steps.map((s, i) => {
              const isDone = s.done || (s.id === "tour" && g.toured);
              return (
                <li key={s.id} className={isDone ? "done" : s === nx ? "now" : ""}>
                  <span className="gd-n">{isDone ? <Icon name="check" /> : i + 1}</span>
                  <span className="stack" style={{ gap: 2, minWidth: 0 }}>
                    <strong>{s.t}</strong>
                    {s === nx && <><span className="soft small">{s.d}</span><button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start", marginTop: 6 }} onClick={() => go(s)}>{s.id === "tour" ? "Start the tour" : "Take me there"}</button></>}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="row"><button className="btn btn-ghost btn-sm" onClick={() => setJourney(true)}>See my journey</button><button className="btn btn-ghost btn-sm" onClick={() => setTour(true)}>Replay the tour</button></div>
        </section>
      )}
      {journey && <Journey onTour={() => { setJourney(false); save({ seen: true }); setTour(true); }} onClose={() => { setJourney(false); save({ seen: true }); }} />}
      {tour && <Tour onEnd={endTour} />}
    </>
  );
}

/** Hint at the top of a destination page after "Take me there". */
export function GuideHint({ step, n }: { step: GuideStep; n: number }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="gd-hint">
      <span className="gd-n">{n}</span>
      <span className="stack" style={{ gap: 2, minWidth: 0 }}><strong>Your guide: {step.t}</strong><span>{step.hint}</span></span>
      <button onClick={() => { setOpen(false); setGuideAction({ hint: null }); }} aria-label="Close hint">Close</button>
    </div>
  );
}

/** Journey and tour buttons for Profile. */
export function GuideReplay() {
  const [journey, setJourney] = useState(false);
  const [tour, setTour] = useState(false);
  return (
    <>
      <div className="card row between nowrap" style={{ padding: 16 }}>
        <span className="stack" style={{ gap: 2 }}><strong>App guide</strong><span className="soft small">See what each page is for, and your journey</span></span>
        <span className="row nowrap" style={{ gap: 6 }}><button className="btn btn-ghost btn-sm" onClick={() => setJourney(true)}>Journey</button><button className="btn btn-secondary btn-sm" onClick={() => setTour(true)}>Replay tour</button></span>
      </div>
      {journey && <Journey onTour={() => { setJourney(false); setTour(true); }} onClose={() => setJourney(false)} />}
      {tour && <Tour onEnd={() => { setTour(false); setGuideAction({ toured: true }); }} />}
    </>
  );
}
