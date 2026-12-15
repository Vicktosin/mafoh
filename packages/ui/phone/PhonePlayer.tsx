"use client";
/**
 * PhonePlayer (spec 8.3, build prompts section 6 contract). Plays agent scenes on a phone at
 * human pace, then lets the learner explore every app. Ported from the prototype's player
 * (startPlay, tickPlay, humanDur, typeLast, fingerTap, openAppAnim, closeAppAnim, smoothScroll,
 * renderSeg, homeHtml, shadeHtml, pushNotif, exploreHtml).
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import type { PhoneEvent, Post, Scene, SceneList } from "@mafoh/simulation/types";
import { BIZ_TYPES, appInfo, appKey, appOf, type ScreenAppId } from "./apps";
import { AppIcon, PhoneCtx, usePhone as usePhoneCtx, type PhoneBusiness, type PhoneCtxValue, type TypingTarget } from "./pieces";
import { HomeScreen, InboxScreen, ListScreen, SceneView, SocialProfile, inboxFiller, type InboxItem } from "./screens";
import { buildSteps, captionOf, evDur, eventAt, extraBefore, humanDur, typeTime, type Step } from "./timing";
import { closeAppAnim, fingerTap, openAppAnim, primeSpeech, relRect, smoothScroll, speak, stopSpeech, type Pt } from "./motion";

export type PhoneSource = { kind: "scenes"; scenes: SceneList } | { kind: "run"; runId: string };
export interface PhoneNotice { app: string; text: string }

export interface PhonePlayerProps {
  source: PhoneSource;
  agentName: string;
  mode?: "play" | "explore";
  onDone?: () => void;
  /** Shown as a button once playback ends, for example "Done. Watch the results". */
  next?: { label?: string; onClick: () => void };
  lowData?: boolean;
  soundDefault?: boolean;
  /** Background notifications while exploring or after the run ends (every 7.5 s). */
  traffic?: () => PhoneNotice;
  /** The impact (results) scene: renames the explore button. */
  impact?: boolean;
  bizName?: string;
  bizType?: number;
  items?: { n: string; p: number }[];
  hours?: string;
  delivery?: string;
  /** Customer messages on a busy day (follower count in the social profile). */
  volume?: number;
  /** Extra posts to fill the social profile grid. */
  fillerPosts?: Post[];
  /** Big post images are made by an image model (the free preview), instead of flat illustrations. */
  aiImages?: boolean;
}

export function PhonePlayer(props: PhonePlayerProps) {
  if (props.source.kind === "run") {
    // TODO(live engine): consume /api/runs/:id/stream (SSE) and append scenes as they arrive.
    return (
      <div className="stack" style={{ alignItems: "center", gap: 12 }} role="status">
        <div className="phone" aria-label="Phone workspace loading"><div className="ph-screen skel" /></div>
        <span className="soft small">Starting {props.agentName}...</span>
      </div>
    );
  }
  return <Player {...props} scenes={props.source.scenes} />;
}

interface Notice { app: string; text: string; ago: string }
interface Live { n: Notice; id: number; out: boolean }
interface SegPlay { s: number; e: number; playing: boolean }
const segLive = (sp: SegPlay, scenes: Scene[]) => sp.playing && sp.e < (scenes[sp.s]?.events.length ?? 0) - 1;

const PAL: [string, string][] = [["#FF5B3A", "#FFFFFF"], ["#1A1B3A", "#FFC53D"], ["#1FC28B", "#0B2B20"], ["#B9A7FF", "#1A1B3A"], ["#FFC53D", "#1A1B3A"], ["#FFF1E6", "#C7381A"]];
function fillerFrom(biz: PhoneBusiness): Post[] {
  const types: [string, string, string][] = [["Offer", "{n}", "10% off this week"], ["New in", "{n}", "Fresh stock just landed"], ["Tip", "How to choose {n}", "Save this for later"], ["Behind the scenes", "Packing your orders", "A morning at {biz}"], ["Customer love", "\"Fast delivery, great price\"", "Thank you for choosing {biz}"], ["Question", "Which one would you pick?", "Tell us in the comments"]];
  const items = biz.items.length ? biz.items : [{ n: "Best seller", p: 5000 }];
  return types.map(([type, title, line], j) => {
    const it = items[j % items.length];
    const f = (s: string) => s.replace("{n}", it.n).replace("{biz}", biz.name);
    return { type, title: f(title), line: f(line), item: it, pal: PAL[j % PAL.length], likes: 40 + j * 13, comments: 3 + j, reach: 400 + j * 90, saves: 2 + j, dms: 1 + (j % 3), day: 1 + j, hour: "7 pm", caption: f(line), comm: [] };
  });
}

function Player(p: PhonePlayerProps & { scenes: SceneList }) {
  const { scenes, agentName, lowData = false, impact = false } = p;
  const steps = useMemo(() => buildSteps(scenes), [scenes]);
  const last = Math.max(0, steps.length - 1);
  const biz: PhoneBusiness = useMemo(
    () => ({
      name: p.bizName?.trim() || "Your business",
      typeLabel: BIZ_TYPES[p.bizType ?? 7] ?? BIZ_TYPES[7],
      items: p.items ?? [],
      hours: p.hours ?? "8am to 8pm, Monday to Saturday",
      delivery: p.delivery ?? "Same-day delivery in town for ₦1,500 if you order before 2 pm",
      volume: p.volume ?? 20,
    }),
    [p.bizName, p.bizType, p.items, p.hours, p.delivery, p.volume],
  );
  const startExplore = p.mode === "explore" || steps.length === 0;

  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  const [playing, setPlaying] = useState(!startExplore);
  const [speed, setSpeed] = useState(1);
  const [explore, setExplore] = useState(startExplore);
  const [stack, setStack] = useState<string[]>(["home"]);
  const [shade, setShade] = useState(false);
  const [shadeHinted, setShadeHinted] = useState(false);
  const [nq, setNq] = useState<Notice[]>(() => {
    const out: Notice[] = [];
    scenes.forEach((sg) => sg.events.forEach((e) => {
      if (e.t === "notif" || e.t === "notif2") out.unshift({ app: e.app, text: e.text, ago: e.t === "notif2" ? `Day ${e.day}` : "Earlier" });
    }));
    return out;
  });
  const [nseen, setNseen] = useState(0);
  const [live, setLive] = useState<Live | null>(null);
  const [segp, setSegp] = useState<SegPlay | null>(null);
  const [sound, setSound] = useState(!!p.soundDefault);

  const screenRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLDivElement>(null);
  const fingerRef = useRef<HTMLDivElement>(null);
  const pending = useRef<{ clone: Element | null; oldTop: number; prev: Step } | null>(null);
  const icRef = useRef<Pt | null>(null);
  const fxTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const doneFired = useRef(false);
  const onDoneRef = useRef(p.onDone);
  useEffect(() => {
    onDoneRef.current = p.onDone;
  });

  const st = steps[Math.min(i, last)];
  const done = i >= last;
  /** Playing and not yet at the last step. */
  const isPlaying = playing && !done;
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const noMotion = lowData || reduced;

  // Auto-advance at human pace. Low-data mode never shortens a step.
  useEffect(() => {
    if (!playing || explore || !st) return;
    if (i >= last) {
      if (!doneFired.current) {
        doneFired.current = true;
        onDoneRef.current?.();
      }
      return;
    }
    const ev = eventAt(scenes, st);
    let extra = auto ? extraBefore(steps, i) : 0;
    if (ev && (ev.t === "out" || ev.t === "prompt")) extra += 900;
    const t = setTimeout(() => {
      const scr = screenRef.current;
      const app = scr?.querySelector(":scope > .app");
      const wasApp = !!app && !app.classList.contains("home");
      const body = scr?.querySelector(":scope > .app .ph-body") as HTMLElement | null;
      pending.current = { clone: wasApp && app ? app.cloneNode(true) as Element : null, oldTop: body?.scrollTop ?? 0, prev: st };
      setAuto(true);
      setI((x) => x + 1);
    }, (humanDur(ev) + extra) / speed);
    return () => clearTimeout(t);
  }, [i, playing, explore, speed, steps, scenes, st, last, auto]);

  // Motion after each auto-advanced step: close, tap, open, scroll, tap send.
  useLayoutEffect(() => {
    const scr = screenRef.current, fx = fxRef.current, finger = fingerRef.current;
    if (!scr || explore) return;
    const bodies = Array.from(scr.querySelectorAll<HTMLElement>(".ph-body"));
    bodies.forEach((b) => (b.scrollTop = b.scrollHeight));
    const pd = pending.current;
    pending.current = null;
    if (!pd || !auto || !st || !fx || !finger) return;
    const push = (fn: () => void, ms: number) => fxTimers.current.push(setTimeout(fn, ms));
    const prev = pd.prev;
    if (st.launch) {
      const ic = scr.querySelector(".hs-ic.tapping");
      if (ic) icRef.current = relRect(scr, ic);
      if (!noMotion) {
        if (pd.clone) closeAppAnim(fx, pd.clone);
        if (ic) fingerTap(scr, fx, finger, ic, { delay: pd.clone ? 750 : 300 });
      }
    } else if (prev.launch) {
      const app = scr.querySelector<HTMLElement>(":scope > .app");
      if (app && !noMotion) openAppAnim(app, icRef.current);
    } else if (prev.s === st.s && !noMotion) {
      const b = scr.querySelector<HTMLElement>(":scope > .app .ph-body");
      if (b) smoothScroll(scr, finger, b, pd.oldTop);
    }
    const ev = eventAt(scenes, st);
    if (!noMotion && ev) {
      const base = extraBefore(steps, i);
      if (ev.t === "out" || ev.t === "prompt") {
        const tt = typeTime(ev) / speed;
        push(() => {
          const s2 = screenRef.current;
          const send = s2?.querySelector(ev.t === "prompt" ? ".sd-in i" : ".ch-input .mic");
          if (s2 && send) fingerTap(s2, fx, finger, send, { dur: 600 });
        }, base + tt + 150);
      } else if (ev.t === "compose" && ev.part === "share") {
        push(() => fingerTap(scr, fx, finger, scr.querySelector(".fd-share"), { dur: 600 }), 300);
      } else if (ev.t === "like") {
        push(() => fingerTap(scr, fx, finger, scr.querySelector(".fd-act svg"), { dur: 500 }), 200);
      }
    }
  }, [i, auto, explore, st, steps, scenes, speed, noMotion]);

  useEffect(() => () => fxTimers.current.forEach(clearTimeout), []);

  // Background traffic notifications.
  const trafficRef = useRef(p.traffic);
  const stateRef = useRef({ shade, explore, playing: isPlaying, done });
  useEffect(() => {
    trafficRef.current = p.traffic;
    stateRef.current = { shade, explore, playing: isPlaying, done };
  });
  const pushNotice = useCallback((n: PhoneNotice) => {
    const notice: Notice = { ...n, ago: "now" };
    setNq((q) => [notice, ...q.map((x) => (x.ago === "now" ? { ...x, ago: "1m ago" } : x))].slice(0, 60));
    if (!stateRef.current.shade) setLive({ n: notice, id: Date.now(), out: false });
  }, []);
  useEffect(() => {
    const iv = setInterval(() => {
      const s = stateRef.current;
      if (!trafficRef.current || s.shade) return;
      if (s.explore || impact || (!s.playing && s.done)) pushNotice(trafficRef.current());
    }, 7500);
    return () => clearInterval(iv);
  }, [impact, pushNotice]);
  useEffect(() => {
    if (!live || live.out) return;
    const a = setTimeout(() => setLive((l) => (l && l.id === live.id ? { ...l, out: true } : l)), 3800);
    return () => clearTimeout(a);
  }, [live]);
  useEffect(() => {
    if (!live?.out) return;
    const b = setTimeout(() => setLive(null), 400);
    return () => clearTimeout(b);
  }, [live]);

  // Replay of one conversation, call or email inside explore mode.
  useEffect(() => {
    if (!segp?.playing) return;
    const seg = scenes[segp.s];
    if (!seg) return;
    if (segp.e >= seg.events.length - 1) return;
    const ev = seg.events[segp.e];
    const next = () => setSegp((x) => (x && x.playing && x.s === segp.s && x.e === segp.e ? { ...x, e: x.e + 1 } : x));
    if (seg.app === "call" && ev?.t === "say") return speak(ev.text, ev.who === seg.title ? "customer" : "agent", sound, next);
    const t = setTimeout(next, ev ? Math.round(evDur(ev) * 1.15) : 600);
    return () => clearTimeout(t);
  }, [segp, scenes, sound]);
  useEffect(() => () => stopSpeech(), []);

  const curBase = useCallback((): string[] => (explore ? stack : st?.launch || !st ? ["home"] : ["home", `seg:${st.s}`]), [explore, stack, st]);
  const enterExplore = (s: string[]) => {
    setStack(s);
    setExplore(true);
    setPlaying(false);
  };

  const act = useCallback(
    (v: string) => {
      if (segp) {
        stopSpeech();
        setSegp(null);
      }
      const base = curBase();
      if (v === "shade") {
        enterExplore(base);
        setShadeHinted(true);
        if (!shade) setNseen(nq.length);
        setShade(!shade);
        return;
      }
      if (v === "nclear") {
        setNq([]);
        setNseen(0);
        return;
      }
      if (v.startsWith("nopen:")) {
        setShade(false);
        setShadeHinted(true);
        enterExplore(["home", `app:${v.slice(6)}`]);
        return;
      }
      setShade(false);
      let s = base;
      if (v === "back") s = s.length > 1 ? s.slice(0, -1) : s;
      else if (v === "home") s = ["home"];
      else if (v.startsWith("open:")) s = [...s, `app:${v.slice(5)}`];
      else if (v.startsWith("seg:")) s = [...s, v];
      enterExplore(s);
    },
    [segp, curBase, nq.length, shade],
  );

  // Pull down from the top of the phone to open the shade.
  const pull = useRef<number | null>(null);
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    pull.current = e.clientY - r.top < 70 ? e.clientY : null;
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (pull.current != null && e.clientY - pull.current > 34) {
      pull.current = null;
      if (!shade) act("shade");
    }
  };

  // Controls.
  const toggle = () => {
    if (done) {
      doneFired.current = false;
      setAuto(false);
      setI(0);
      setPlaying(true);
    } else setPlaying((x) => !x);
  };
  const stepTo = (n: number) => {
    setPlaying(false);
    setAuto(false);
    setI(Math.max(0, Math.min(last, n)));
  };
  const replay = () => {
    doneFired.current = false;
    setExplore(false);
    setShade(false);
    setSegp(null);
    setAuto(false);
    setI(0);
    setPlaying(true);
  };

  // Typing target: the bubble or Studio brief of the current auto-advanced step.
  const typing: TypingTarget | null = useMemo(() => {
    if (!st || st.launch || explore || !auto) return null;
    const ev = eventAt(scenes, st);
    if (!ev || (ev.t !== "out" && ev.t !== "prompt")) return null;
    return { s: st.s, e: st.e, delay: extraBefore(steps, i), dur: typeTime(ev) / speed };
  }, [st, explore, auto, scenes, steps, i, speed]);

  const nCount = Math.max(0, nq.length - nseen);
  const ctx: PhoneCtxValue = { biz, agentName, act, typing, lowData, nCount, aiImages: !!p.aiImages && !lowData };

  // Screen for the current state.
  let screen: ReactNode = null;
  let banner: PhoneNotice | null = null;
  let segOverlay: ReactNode = null;
  if (explore) {
    const top = stack[stack.length - 1] ?? "home";
    screen = <ExploreScreen top={top} scenes={scenes} segp={segp} filler={p.fillerPosts ?? fillerFrom(biz)} />;
    if (segp && top === `seg:${segp.s}`) {
      const seg = scenes[segp.s];
      segOverlay = (
        <div className="seg-bar">
          {seg?.app === "call" && (
            <button type="button" className="seg-btn ghost" onClick={() => setSound((x) => { if (!x) primeSpeech(); else stopSpeech(); return !x; })}>
              {sound ? "Mute" : "Turn sound on"}
            </button>
          )}
          <button type="button" className="seg-btn" onClick={() => { stopSpeech(); setSegp(null); }}>{segLive(segp, scenes) ? "Stop" : "Done"}</button>
        </div>
      );
    } else if (top.startsWith("seg:")) {
      const si = +top.slice(4), seg = scenes[si];
      if (seg && !["lock", "dash", "list"].includes(seg.app)) {
        const lbl = seg.app === "call" ? "Play the call" : seg.app === "mail" ? "Watch the reply being written" : seg.app === "browser" ? "Watch it being built" : seg.app === "feed" ? "Watch it happen" : seg.app === "ads" ? "Watch it being set up" : "Watch the conversation";
        segOverlay = (
          <button type="button" className="seg-play" onClick={() => { stopSpeech(); if (sound) primeSpeech(); setSegp({ s: si, e: 0, playing: true }); }}>
            <PlayGlyph /> {lbl}
          </button>
        );
      }
    }
  } else if (st) {
    const seg = scenes[st.s];
    if (st.launch) screen = <HomeScreen tapId={appOf(seg)} />;
    else {
      screen = <SceneView seg={seg} s={st.s} evs={seg.events.slice(0, st.e + 1)} live={playing || i < last} />;
      const cur = seg.events[st.e];
      if (cur?.t === "notif") banner = cur;
    }
  }

  const { cap, fail } = st ? captionOf(scenes, st, agentName) : { cap: "", fail: false };
  const caption = explore ? "Your phone. Tap any app to look around" : `${fail ? "Mistake: " : done ? "" : `Step ${i + 1} of ${steps.length}: `}${cap}`;

  return (
    <PhoneCtx.Provider value={ctx}>
      <section className="stack" style={{ gap: 12 }} aria-label={`Phone workspace: ${agentName} at work`}>
        {done && !explore && p.next && (
          <div className="row" style={{ justifyContent: "center" }}>
            <button type="button" className="btn btn-primary" onClick={p.next.onClick}>{p.next.label ?? "Done. Watch the results"}</button>
          </div>
        )}
        <div className={`pl-cap${!explore && fail ? " bad" : ""}`} aria-live="polite">{caption}</div>
        <div className="pl-wrap">
          <div className="phone" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => (pull.current = null)}>
            <div className="ph-screen" ref={screenRef}>
              {screen}
              {banner && <NoticeBanner n={banner} onOpen={() => act(`nopen:${appKey(banner!.app)}`)} />}
              {live && !shade && <NoticeBanner n={live.n} live out={live.out} key={live.id} onOpen={() => act(`nopen:${appKey(live.n.app)}`)} />}
              {shade && <Shade nq={nq} bizName={biz.name} />}
              {explore && !shadeHinted && !shade && <div className="sh-hint">Pull down for notifications</div>}
              {segOverlay}
              <div ref={fxRef} className="ph-fx" aria-hidden="true" />
              <div ref={fingerRef} className="finger" aria-hidden="true" />
            </div>
            <div className="ph-island" />
            <button type="button" className="ph-home" onClick={() => act("home")} aria-label="Home" />
          </div>
        </div>
        {explore ? (
          <div className="row" style={{ justifyContent: "center" }}>
            {steps.length > 0 && <button type="button" className="btn btn-secondary btn-sm" onClick={replay}>Replay from the start</button>}
            {steps.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setExplore(false); setShade(false); setSegp(null); setPlaying(false); setAuto(false); }}>Back to step by step</button>}
          </div>
        ) : (
          <>
            <div className="pl-ctrl">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => stepTo(i - 1)} disabled={i === 0} aria-label="Previous step">‹ Back</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={toggle}>{isPlaying ? "Pause" : done ? "Replay" : "Play"}</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => stepTo(i + 1)} disabled={done} aria-label="Next step">Next ›</button>
            </div>
            <div className="row" style={{ justifyContent: "center" }}>
              {!done && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSpeed((x) => (x > 1 ? 1 : 2.5))}>{speed > 1 ? "Normal speed" : "Faster"}</button>}
              {!done && <button type="button" className="btn btn-ghost btn-sm" onClick={() => stepTo(last)}>Skip to the end</button>}
              <button type="button" className="btn btn-primary btn-sm" onClick={() => enterExplore(["home"])}>{impact && done ? "Explore everything on the phone" : "Explore the phone yourself"}</button>
            </div>
          </>
        )}
      </section>
    </PhoneCtx.Provider>
  );
}

const PlayGlyph = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" style={{ verticalAlign: "-1px" }}><path d="M8 5l11 7-11 7z" fill="currentColor" /></svg>
);

function NoticeBanner({ n, onOpen, live = false, out = false }: { n: PhoneNotice; onOpen: () => void; live?: boolean; out?: boolean }) {
  const id = appKey(n.app);
  return (
    <button type="button" className={`ph-notif${live ? " live" : ""}${out ? " out" : ""}`} onClick={onOpen} aria-label={`${n.app}: ${n.text}`}>
      <span className="pn-row"><AppIcon id={id} cls="pn-ic" /><span className="pn-app">{n.app}</span><span className="pn-now">now</span></span>
      <span className="pn-txt">{n.text}</span>
    </button>
  );
}

function Shade({ nq, bizName }: { nq: Notice[]; bizName: string }) {
  const ctx = usePhoneCtx();
  return (
    <div className="shade" role="dialog" aria-label="Notifications">
      <div className="sh-top"><span className="sh-time">9:41</span><span className="sh-date">{bizName}</span></div>
      <div className="sh-head"><strong>Notifications</strong>{nq.length > 0 && <button type="button" className="sh-clear" onClick={() => ctx.act("nclear")}>Clear all</button>}</div>
      <div className="sh-list">
        {nq.length ? nq.map((n, i) => (
          <button type="button" key={i} className="sh-n" onClick={() => ctx.act(`nopen:${appKey(n.app)}`)}>
            <AppIcon id={appKey(n.app)} cls="pn-ic" />
            <span className="sh-t"><span className="pn-row"><strong>{n.app}</strong><span className="pn-now">{n.ago}</span></span><span>{n.text}</span></span>
          </button>
        )) : <div className="sh-empty">No notifications</div>}
      </div>
      <button type="button" className="sh-handle" onClick={() => ctx.act("shade")} aria-label="Close notifications"><i /></button>
    </div>
  );
}


const segPreview = (sg: Scene) => {
  const evs = sg.events.filter((e) => ("text" in e && e.text) || ("title" in e && e.title));
  const l = evs[evs.length - 1] as (PhoneEvent & { text?: string; title?: string }) | undefined;
  return l?.text || l?.title || sg.sub || "";
};

function badgesOf(scenes: Scene[]) {
  const b: Record<string, number> = {};
  scenes.forEach((sg) => {
    let id: string = appOf(sg);
    if (id === "dms") id = "social";
    b[id] = (b[id] ?? 0) + 1;
  });
  return b;
}

function Row({ i, av, avStyle, title, sub, time }: { i?: number; av: string; avStyle?: CSSProperties; title: string; sub: ReactNode; time?: string }) {
  const { act } = usePhoneCtx();
  return i != null ? (
    <button type="button" className="lx-row" onClick={() => act(`seg:${i}`)}><span className="lx-av" style={avStyle}>{av}</span><span className="lx-t"><strong>{title}</strong><span>{sub}</span></span>{time && <span className="lx-time">{time}</span>}</button>
  ) : (
    <div className="lx-row"><span className="lx-av" style={avStyle}>{av}</span><span className="lx-t"><strong>{title}</strong><span style={{ whiteSpace: "normal" }}>{sub}</span></span>{time && <span className="lx-time">{time}</span>}</div>
  );
}

function ExploreScreen({ top, scenes, segp, filler }: { top: string; scenes: Scene[]; segp: SegPlay | null; filler: Post[] }) {
  const bizName = usePhoneCtx().biz.name;
  if (top === "home") return <HomeScreen badges={badgesOf(scenes)} />;
  if (top.startsWith("seg:")) {
    const i = +top.slice(4), seg = scenes[i];
    if (!seg) return <HomeScreen />;
    if (segp && segp.s === i) return <SceneView seg={seg} s={i} evs={seg.events.slice(0, segp.e + 1)} live={segLive(segp, scenes)} />;
    return <SceneView seg={seg} s={i} evs={seg.events} live={false} />;
  }
  const id = top.slice(4) as ScreenAppId;
  const idx = scenes.map((_, i) => i).filter((i) => appOf(scenes[i]) === id);
  const lock = scenes.find((s) => s.app === "lock");
  const lockEvents = (lock?.events ?? []).filter((e): e is Extract<PhoneEvent, { t: "notif2" }> => e.t === "notif2");

  if (id === "mail") {
    const mails = scenes.map((_, i) => i).filter((i) => scenes[i].app === "mail");
    const items: InboxItem[] = [
      ...mails.map((i): InboxItem => {
        const evs = scenes[i].events;
        const first = evs.find((e) => e.t === "in") as { text?: string; who?: string } | undefined;
        const replied = evs.some((e) => e.t === "out");
        return { from: first?.who ?? scenes[i].sub ?? "?", subject: scenes[i].title, snippet: first?.text ?? "", time: `9:${41 - i} AM`, unread: !replied, tag: replied ? "Replied" : undefined, open: `seg:${i}` };
      }),
      ...lockEvents.filter((e) => e.app === "Yu mail").map((e): InboxItem => ({ from: "Mafoh", subject: e.text, snippet: e.text, time: `Day ${e.day}` })),
      ...inboxFiller(bizName),
    ];
    return <InboxScreen items={items} />;
  }
  if (id === "phone") {
    return <ListScreen title="Recent calls" rows={idx.map((i) => <Row key={i} i={i} av={scenes[i].title[0]} avStyle={{ background: "#34C759", color: "#fff" }} title={scenes[i].title} sub={`${scenes[i].sub ?? ""} · made by your agent`} time={`0:${String(scenes[i].events.filter((e) => e.t === "say").length * 9).padStart(2, "0")}`} />)} />;
  }
  if (id === "mafoh") {
    const dash = scenes.findIndex((s) => s.app === "dash");
    if (dash > -1) return <SceneView seg={scenes[dash]} s={dash} evs={scenes[dash].events} live={false} />;
    const rows: ReactNode[] = [];
    scenes.forEach((sg) => sg.events.forEach((e, j) => {
      if (e.t === "notif") rows.push(<Row key={`${rows.length}-${j}`} av="M" avStyle={{ background: "#FF5B3A", color: "#fff" }} title={e.app} sub={e.text} />);
      if (e.fail && "text" in e) rows.push(<Row key={`${rows.length}-f${j}`} av="!" avStyle={{ background: "#E5483A", color: "#fff" }} title="Mistake" sub={e.text} />);
    }));
    return <ListScreen title="Mafoh · your agents" rows={rows} />;
  }
  if (id === "notifs") {
    return <ListScreen title="Notifications" rows={lockEvents.map((e, j) => <Row key={j} av={e.app[0]} avStyle={{ background: "#FF5B3A", color: "#fff" }} title={e.app} sub={e.text} time={`Day ${e.day}`} />)} />;
  }
  if (id === "social") {
    const posts = scenes.map((sg, i) => ({ sg, i })).filter(({ sg }) => sg.app === "feed" && sg.mode === "post" && sg.post).map(({ sg, i }) => ({ i, post: sg.post! }));
    const dms = scenes.filter((sg) => appOf(sg) === "dms").length;
    return <SocialProfile posts={posts} filler={filler} dms={dms} />;
  }
  if (["chats", "sms", "dms"].includes(id) || idx.length !== 1) {
    return (
      <ListScreen
        title={id === "dms" ? "Direct messages" : appInfo(id).name}
        rows={idx.map((i) => <Row key={i} i={i} av={(scenes[i].title || "?")[0]} title={scenes[i].title} sub={segPreview(scenes[i])} time={scenes[i].app === "call" ? "Call" : `9:4${i % 10}`} />)}
      />
    );
  }
  return <SceneView seg={scenes[idx[0]]} s={idx[0]} evs={scenes[idx[0]].events} live={false} />;
}
