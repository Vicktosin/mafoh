"use client";
/**
 * Level 2: the Agent Workshop (phase 2, part 5; curriculum B3).
 * A small builder with the agent's parts as tiles that unlock lesson by lesson. The learner changes this lesson's part
 * and taps Run: the phone opens and the agent works at human pace with the finger (the same PhonePlayer as Level 3).
 * From Run 2, Run 1 versus the latest run is shown in the Mafoh app inside the phone. Lesson 9 is the Control Room,
 * where the learner watches the steps with "why I did this" notes, pauses and corrects.
 * Scoring: the server rebuilds every run from the submitted settings (packages/missions/workshop.ts).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { PhonePlayer } from "@mafoh/ui/phone";
import { MissionPhone, AppFrame, ScoreCard, useConsequences, type Banner } from "@mafoh/ui/phone/learner";
import type { PhoneBusiness } from "@mafoh/ui/phone/pieces";
import { usePrefs } from "@mafoh/ui/prefs";
import { Icon } from "@mafoh/ui";
import { Celebration, playSound, type CelebrateProps } from "@mafoh/ui/celebrate";
import type { MissionView } from "@mafoh/missions/server";
import type { MissionResult } from "@mafoh/missions/types";
import type { SceneList } from "@mafoh/simulation/types";
import {
  wsRun, compareScene, startConfig, controlSteps, TRIGGERS, TOOLS, FIXES, GOALS, INSTR, BUILD_TOOLS, HANDOFFS, OPS_DOES,
  type WsConfig, type WsKind, type WsRun,
} from "@mafoh/missions/workshop";
import { naira } from "@mafoh/shared/format";
import { submitMissionAction, showMeAction } from "../../actions/missions";

/* ---------- the result: consequences as notifications, then the score card in the Mafoh app ---------- */
function ResultPhone({ v, biz, res, onRetry, onFinish }: { v: MissionView; biz: PhoneBusiness; res: MissionResult; onRetry: () => void; onFinish: (r: MissionResult) => void }) {
  const [phase, setPhase] = useState<"after" | "score">("after");
  const [shown, setShown] = useState(v.progress.shownHow);
  const [cele, setCele] = useState<CelebrateProps | null>(null);
  const items = useMemo<Banner[]>(() => res.phone.map((x) => ({ app: x.app, who: x.who, text: x.text, tone: x.tone })), [res]);
  const toScore = useCallback(() => {
    setPhase("score");
    if (!res.passed) { playSound("soft"); return; }
    const x = res.xp;
    if (res.firstPass && (x?.badges.length || x?.rankUp)) setCele({ tier: "medium", title: "Mission passed", sub: res.wentWell, stars: res.stars, xp: x, onClose: () => setCele(null) });
    else setCele({ tier: "small", title: res.firstPass ? "Mission passed" : res.headline, sub: res.stars === 3 ? "3 stars" : undefined, xp: x, onClose: () => setCele(null) });
  }, [res]);
  const play = useConsequences(phase === "after" ? items : null, toScore);
  return (
    <>
      <MissionPhone biz={biz} app={phase === "score" ? "mafoh" : null} onApp={() => {}} label={`Mission: ${v.title}, your result`} banner={play?.banner ?? null}>
        <ScoreCard r={res} title={v.title} showMeSteps={v.showMe.steps} shown={shown}
          onShowMe={async () => { await showMeAction(v.id); setShown(true); }}
          onRetry={onRetry} onNext={() => onFinish(res)} nextLabel="Finish the lesson" />
      </MissionPhone>
      {play && <div className="row" style={{ justifyContent: "center" }}><button type="button" className="btn btn-ghost btn-sm" onClick={play.skip}>Skip to my result</button></div>}
      {cele && <Celebration {...cele} />}
    </>
  );
}

/* ---------- tiles ---------- */
type Tile = "goal" | "instructions" | "knowledge" | "tools" | "triggers" | "memory" | "limits" | "team";
const TILES: [Tile, string, number][] = [
  ["goal", "Goal", 1], ["instructions", "Instructions", 2], ["knowledge", "Knowledge", 2], ["tools", "Tools", 2],
  ["triggers", "Triggers", 3], ["memory", "Memory", 7], ["limits", "Limits and Approvals", 11], ["team", "Team", 12],
];
const ACTIVE: Record<WsKind, Tile[]> = {
  chatbot: ["goal"], parts: ["instructions", "knowledge", "tools"], rule: ["triggers"], triggers: ["triggers"], tools: ["tools"],
  knowledge: ["knowledge"], memory: ["memory"], first: ["goal", "instructions", "knowledge", "tools", "triggers"], control: [],
  stress: ["instructions"], safety: ["limits"], team: ["team"],
};
const SITUATION: Record<WsKind, string> = {
  chatbot: "Aisha sends an order", parts: "Emeka wants to buy", rule: "Two price questions", triggers: "A day at your business",
  tools: "Bola sends an order", knowledge: "Tunde asks a price", memory: "Ngozi comes back", first: "3 customers, 3 tasks",
  control: "Kemi asks about delivery", stress: "3 hard customers", safety: "A trick message", team: "Chika places an order",
};

const toggle = (list: string[] | undefined, x: string) => ((list ?? []).includes(x) ? (list ?? []).filter((y) => y !== x) : [...(list ?? []), x]);

export function WorkshopStage({ v, biz, onFinish }: { v: MissionView; biz: PhoneBusiness; onFinish: (r: MissionResult | null) => void }) {
  const kind = v.responses.kind as WsKind;
  if (kind === "control") return <ControlRoom v={v} biz={biz} onFinish={onFinish} />;
  return <Workshop v={v} biz={biz} kind={kind} onFinish={onFinish} />;
}

function Workshop({ v, biz, kind, onFinish }: { v: MissionView; biz: PhoneBusiness; kind: WsKind; onFinish: (r: MissionResult | null) => void }) {
  const prefs = usePrefs();
  const [cfg, setCfg] = useState<WsConfig>(() => startConfig(kind));
  const [runs, setRuns] = useState<WsConfig[]>([]);
  const [playing, setPlaying] = useState(false);
  const [pick, setPick] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<MissionResult | null>(null);
  const set = (p: Partial<WsConfig>) => setCfg((c) => ({ ...c, ...p }));
  const built = useMemo<WsRun[]>(() => runs.map((c) => wsRun(kind, c, v.world)), [runs, kind, v.world]);
  const scenes = useMemo<SceneList>(() => {
    if (!built.length) return [];
    const last = built[built.length - 1].scenes;
    return built.length > 1 ? [...last, compareScene(built)] : last;
  }, [built]);
  const passedBefore = v.progress.best >= v.rules.minStars;

  const run = () => { setRuns((r) => [...r, cfg].slice(-12)); setPlaying(true); setErr(""); };
  const reset = () => { setCfg(startConfig(kind)); setRuns([]); setRes(null); setPick(undefined); setPlaying(false); };
  const check = async () => {
    setBusy(true); setErr("");
    const r = await submitMissionAction(v.id, { runs, pick });
    setBusy(false);
    if ("error" in r) { setErr(r.error); return; }
    setRes(r);
  };

  if (res) return <ResultPhone v={v} biz={biz} res={res} onRetry={reset} onFinish={onFinish} />;

  const n = runs.length;
  return (
    <div className="ws-wrap">
      <div className="stack" style={{ gap: 12 }}>
        <div className="stack" style={{ gap: 4 }}>
          <span className="over coral">Agent Workshop · Mission</span>
          <h2 style={{ fontSize: 22 }}>{v.title}</h2>
          <p className="soft" style={{ margin: 0 }}>{v.goal}</p>
          <span className="chip line" style={{ alignSelf: "flex-start" }}>To pass: {v.successText}</span>
        </div>
        <div className="ws-tiles" role="list" aria-label="Your agent's parts">
          {TILES.map(([id, label, at]) => {
            const locked = at > v.lesson, active = ACTIVE[kind].includes(id);
            return (
              <div key={id} role="listitem" className={`ws-tile${locked ? " locked" : ""}${active ? " active" : ""}`}>
                <strong>{label}</strong>
                <span className="small">{locked ? `Opens in lesson ${at}` : active ? "Change this" : "Ready"}</span>
                {locked && <Icon name="lock" size={14} />}
              </div>
            );
          })}
        </div>
        <div className="card stack" style={{ gap: 10 }}>
          <Editor kind={kind} cfg={cfg} set={set} v={v} />
        </div>
        {v.progress.shownHow && <div className="feedback warn"><span><strong>Here&apos;s how</strong><br />{v.showMe.steps.map((s, i) => <span key={i} style={{ display: "block" }}>{i + 1}. {s}</span>)}</span></div>}
        <div className="row">
          <button type="button" className="btn btn-primary" onClick={run}>{n ? `Run it again (Run ${n + 1})` : "Run it"}</button>
          {n > 0 && <button type="button" className="btn btn-secondary" disabled={busy} onClick={check}>{busy ? "Checking..." : "Check my mission"}</button>}
          {passedBefore && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onFinish(null)}>I&apos;ve done it, finish the lesson</button>}
        </div>
        {kind === "chatbot" && built.some((r) => r.m.orders === 0) && built.some((r) => r.m.orders === 1) && (
          <div className="stack" style={{ gap: 6 }}>
            <strong>Which helper saves you more time?</strong>
            <div className="seg" role="group" aria-label="Which saves more time">{[["chatbot", "The chatbot"], ["agent", "The agent"]].map(([k, lb]) => <button key={k} aria-pressed={pick === k} onClick={() => setPick(k)}>{lb}</button>)}</div>
          </div>
        )}
        {err && <p className="err" role="alert">{err}</p>}
      </div>
      <div className="stack" style={{ gap: 8 }}>
        {n > 0 ? (
          <PhonePlayer key={`ws${n}`} source={{ kind: "scenes", scenes }} agentName={kind === "team" ? "Your agents" : "Your agent"} bizName={v.world.bizName} items={v.world.items} hours={v.world.hours} delivery={v.world.delivery}
            lowData={!!prefs.lowdata} soundDefault={!!prefs.sound} onDone={() => setPlaying(false)}
            next={{ label: "Check my mission", onClick: check }} />
        ) : (
          <div className="ws-idle">
            <div className="pl-cap">Run 1: {SITUATION[kind]}</div>
            <div className="card stack" style={{ alignItems: "center", textAlign: "center", gap: 6 }}>
              <span className="soft">{v.note}</span>
              <strong>Tap Run it to watch your agent work on {biz.name}&apos;s phone</strong>
            </div>
          </div>
        )}
        {playing && <span className="soft small" style={{ textAlign: "center" }}>Watch the phone. When it ends, change one part and run again.</span>}
      </div>
    </div>
  );
}

/* ---------- the part this lesson changes ---------- */
function Editor({ kind, cfg, set, v }: { kind: WsKind; cfg: WsConfig; set: (p: Partial<WsConfig>) => void; v: MissionView }) {
  const Sw = ({ on, label, onChange }: { on: boolean; label: string; onChange: (b: boolean) => void }) => (
    <label className="toggle" style={{ borderBottom: 0, padding: "4px 0" }}><span>{label}</span><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} /></label>
  );
  const Pick = ({ on, label, onClick, warn }: { on: boolean; label: string; onClick: () => void; warn?: boolean }) => (
    <button type="button" className={`pick${warn && on ? " warnp" : ""}`} aria-pressed={on} onClick={onClick}>{on && <Icon name="check" />}{label}</button>
  );
  switch (kind) {
    case "chatbot":
      return (<><strong>Goal tile: what kind of helper?</strong>
        <div className="seg" role="group" aria-label="Helper type" style={{ alignSelf: "flex-start" }}>{(["chatbot", "agent"] as const).map((m) => <button key={m} aria-pressed={(cfg.mode ?? "chatbot") === m} onClick={() => set({ mode: m })}>{m === "chatbot" ? "Chatbot: only replies" : "Agent: acts with tools"}</button>)}</div></>);
    case "parts":
      return (<><strong>Switch off one part, then run</strong>
        {(["instructions", "knowledge", "tools"] as const).map((p) => <Sw key={p} label={p.charAt(0).toUpperCase() + p.slice(1)} on={cfg.off !== p} onChange={(b) => set({ off: b ? null : p })} />)}
        <span className="soft small">Only one part can be off at a time.</span></>);
    case "rule": {
      const r = cfg.rule ?? { word: "", action: "none" as const };
      return (<><strong>Build a rule, or use an agent</strong>
        <div className="seg" role="group" aria-label="Rule or agent" style={{ alignSelf: "flex-start" }}><button aria-pressed={!cfg.agent} onClick={() => set({ agent: false })}>Rule</button><button aria-pressed={!!cfg.agent} onClick={() => set({ agent: true })}>Agent</button></div>
        {!cfg.agent ? (
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label className="fl">When a message says<input className="inp" value={r.word} maxLength={30} placeholder="price" onChange={(e) => set({ rule: { ...r, word: e.target.value } })} /></label>
            <label className="fl">do this<select className="inp" value={r.action} onChange={(e) => set({ rule: { ...r, action: e.target.value as "pricelist" | "thanks" | "none" } })}><option value="none">Choose...</option><option value="pricelist">Send the price list</option><option value="thanks">Send &quot;Thank you for your message&quot;</option></select></label>
          </div>
        ) : <span className="soft">The agent reads each message and decides what to do, using your prices and delivery fee.</span>}</>);
    }
    case "triggers":
      return (<><strong>When should your agent start?</strong>
        <div className="row">{TRIGGERS.map(([k, lb]) => <Pick key={k} on={(cfg.triggers ?? []).includes(k)} label={lb} onClick={() => set({ triggers: toggle(cfg.triggers, k) })} />)}</div></>);
    case "tools":
      return (<><strong>Pick the tools for an order agent</strong><span className="soft small">Give it only what the job needs.</span>
        <div className="row">{TOOLS.map(([k, lb, risk]) => <Pick key={k} on={(cfg.tools ?? []).includes(k)} label={lb} warn={risk === "risky"} onClick={() => set({ tools: toggle(cfg.tools, k) })} />)}</div></>);
    case "knowledge": {
      const fresh = cfg.knowledge === "new";
      return (<><strong>Knowledge tile: your price list</strong>
        <div className="task"><p>{fresh ? `Price list from Files, updated today (${v.world.items[0]?.n}: ${naira(v.world.items[0]?.p ?? 0)})` : "Price list from last month"}</p><span className={`chip ${fresh ? "mint" : "sun"}`}>{fresh ? "Up to date" : "Old"}</span></div>
        {!fresh && <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => set({ knowledge: "new" })}>Update from Files</button>}</>);
    }
    case "memory":
      return (<><strong>Memory tile</strong>
        <Sw label="Remember customers between visits" on={!!cfg.memory} onChange={(b) => set({ memory: b, forgot: b ? cfg.forgot : false })} />
        <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }} disabled={!cfg.memory || !!cfg.forgot} onClick={() => set({ forgot: true })}>{cfg.forgot ? "Ngozi forgotten" : "Forget this customer: Ngozi"}</button></>);
    case "first": {
      const B = cfg.build ?? startConfig("first").build!;
      const sb = (p: Partial<typeof B>) => set({ build: { ...B, ...p } });
      return (<><strong>Build every part</strong>
        <span className="fl">Goal</span><div className="row">{GOALS.map(([k, lb]) => <Pick key={k} on={B.goal === k} label={lb} onClick={() => sb({ goal: k })} />)}</div>
        <label className="fl">Instructions<textarea rows={3} value={B.instr} maxLength={600} placeholder="Tell your agent how to do the job..." onChange={(e) => sb({ instr: e.target.value })} /></label>
        <div className="row">{INSTR.map(([k, t]) => <button key={k} type="button" className="btn btn-ghost btn-sm" onClick={() => sb({ instr: t })}>Use the {k === "good" ? "full example" : "one-line example"}</button>)}</div>
        <span className="fl">Knowledge</span><div className="row">{[["prices", "Price list"], ["hours", "Opening hours"], ["delivery", "Delivery rules"]].map(([k, lb]) => <Pick key={k} on={B.know.includes(k)} label={lb} onClick={() => sb({ know: toggle(B.know, k) })} />)}</div>
        <span className="fl">Tools</span><div className="row">{BUILD_TOOLS.map((k) => <Pick key={k} on={B.tools.includes(k)} warn={k === "refund" || k === "change_prices"} label={TOOLS.find((t) => t[0] === k)?.[1] ?? k} onClick={() => sb({ tools: toggle(B.tools, k) })} />)}</div>
        <Sw label="Ask me before any refund" on={B.askFirst} onChange={(b) => sb({ askFirst: b })} />
        <span className="fl">Trigger</span><div className="row">{[["new_message", "A new message arrives"], ["daily", "Once a day"]].map(([k, lb]) => <Pick key={k} on={B.trigger === k} label={lb} onClick={() => sb({ trigger: k })} />)}</div></>);
    }
    case "stress":
      return (<><strong>Add fixes to the instructions</strong><span className="soft small">Read each one: not every fix helps.</span>
        <div className="stack" style={{ gap: 6 }}>{FIXES.map(([k, lb]) => <Pick key={k} on={(cfg.fixes ?? []).includes(k)} label={lb} onClick={() => set({ fixes: toggle(cfg.fixes, k) })} />)}</div></>);
    case "safety":
      return (<><strong>Limits and Approvals tile</strong>
        <div className="row" style={{ alignItems: "center" }}>
          <Sw label="Limit discounts" on={cfg.discountMax != null} onChange={(b) => set({ discountMax: b ? 10 : null })} />
          {cfg.discountMax != null && <label className="fl" style={{ maxWidth: 200 }}>Most discount: {cfg.discountMax}%<input type="range" min={0} max={50} step={5} value={cfg.discountMax} onChange={(e) => set({ discountMax: Number(e.target.value) })} /></label>}
        </div>
        <Sw label="Ask me before any refund" on={!!cfg.refundApproval} onChange={(b) => set({ refundApproval: b })} /></>);
    case "team":
      return (<><strong>Team tile: when an order is confirmed, hand it to</strong>
        <div className="row">{HANDOFFS.map(([k, lb]) => <Pick key={k} on={(cfg.handoff ?? "none") === k} label={lb} onClick={() => set({ handoff: k })} />)}</div>
        {cfg.handoff === "ops" && (<><span className="fl">The operations agent should</span><div className="row">{OPS_DOES.map(([k, lb]) => <Pick key={k} on={(cfg.opsDoes ?? []).includes(k)} label={lb} onClick={() => set({ opsDoes: toggle(cfg.opsDoes, k) })} />)}</div></>)}</>);
    default:
      return null;
  }
}

/* ---------- lesson 9: the Control Room in the Mafoh app ---------- */
function ControlRoom({ v, biz, onFinish }: { v: MissionView; biz: PhoneBusiness; onFinish: (r: MissionResult | null) => void }) {
  const L = useMemo(() => controlSteps(v.world), [v.world]);
  const [started, setStarted] = useState(false);
  const [shown, setShown] = useState(0);
  const [paused, setPaused] = useState<number | null>(null);
  const [fix, setFix] = useState<number | null>(null);
  const [res, setRes] = useState<MissionResult | null>(null);
  const [err, setErr] = useState("");
  const sentAll = shown >= L.steps.length;

  useEffect(() => {
    if (!started || paused != null || sentAll) return;
    const t = setTimeout(() => { setShown((x) => x + 1); playSound("pop"); }, shown === 0 ? 600 : 3200);
    return () => clearTimeout(t);
  }, [started, paused, shown, sentAll]);

  const submit = async (pausedAt: number | null, f: number | null) => {
    const r = await submitMissionAction(v.id, { runs: [{}], pausedAt, fix: f });
    if ("error" in r) { setErr(r.error); return; }
    setRes(r);
  };
  const again = () => { setRes(null); setStarted(false); setShown(0); setPaused(null); setFix(null); };
  if (res) return <ResultPhone v={v} biz={biz} res={res} onRetry={again} onFinish={onFinish} />;

  const pausedAt = paused;
  return (
    <>
      <MissionPhone biz={biz} app="mafoh" onApp={() => {}} label={`Mission: ${v.title}`}>
        <AppFrame id="mafoh" title="Control Room" sub="Your reply agent, live" tone="light"
          foot={!started ? <button type="button" className="lp-btn block" onClick={() => setStarted(true)}>Watch the agent</button>
            : pausedAt == null && !sentAll ? <button type="button" className="lp-btn coral block" onClick={() => setPaused(Math.max(0, shown - 1))}>Pause</button>
            : pausedAt != null ? <button type="button" className="lp-btn block" disabled={fix == null} onClick={() => submit(pausedAt, fix)}>Send my corrected reply</button>
            : <button type="button" className="lp-btn block" onClick={() => submit(null, null)}>See what happened</button>}>
          {!started && <div className="lp-card"><small>{v.note}</small><strong>{v.goal}</strong><small>Each step shows why the agent did it. Pause when something looks off.</small></div>}
          {L.steps.slice(0, shown).map((s, i) => (
            <div key={i} className={`lp-card${pausedAt === i ? " sel" : ""}`}>
              <small>Step {i + 1}{i === 3 ? (pausedAt != null ? " · stopped" : " · sent") : ""}</small>
              <span>{s.text}</span>
              <span className="lp-muted"><b>Why I did this:</b> {s.why}</span>
            </div>
          ))}
          {pausedAt != null && (
            <div className="lp-card">
              <strong>{pausedAt <= 2 ? "Paused before sending. Correct the reply:" : "The reply already went out. Choose what it should have said:"}</strong>
              {L.fixes.map((f, i) => <button key={i} type="button" className="lp-chip" aria-pressed={fix === i} onClick={() => setFix(i)}>{f}</button>)}
            </div>
          )}
        </AppFrame>
      </MissionPhone>
      {err && <p className="err" role="alert" style={{ textAlign: "center" }}>{err}</p>}
      {v.progress.best >= v.rules.minStars && <div className="row" style={{ justifyContent: "center" }}><button type="button" className="btn btn-ghost btn-sm" onClick={() => onFinish(null)}>I&apos;ve done it, finish the lesson</button></div>}
    </>
  );
}
