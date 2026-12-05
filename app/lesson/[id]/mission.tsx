"use client";
/**
 * Level 1 missions, played by the learner on their own phone (phase 2, part 4).
 * Everything happens inside the phone: the brief and the score card live in the Mafoh app, the work in Ask AI,
 * Doochat, Files and Studio, and the results arrive as notifications. Scoring is done on the server.
 */
import { useCallback, useMemo, useState } from "react";
import { MissionPhone, AppFrame, Bubble, WordByWord, ScoreCard, useConsequences, type Banner } from "@mafoh/ui/phone/learner";
import type { PhoneBusiness } from "@mafoh/ui/phone/pieces";
import { appInfo } from "@mafoh/ui/phone/apps";
import { Celebration, playSound, type CelebrateProps } from "@mafoh/ui/celebrate";
import type { AppId } from "@mafoh/simulation/types";
import type { MissionView } from "@mafoh/missions/server";
import type { MissionResult, MissionType } from "@mafoh/missions/types";
import { scorePrompt } from "@mafoh/missions/rubric";
import { naira } from "@mafoh/shared/format";
import { submitMissionAction, showMeAction, askAiAction } from "../../actions/missions";

type St = Record<string, unknown>;
type Phase = "brief" | "play" | "busy" | "after" | "score";

const ENTRY: Record<MissionType, AppId | null> = {
  myth_fact: "chats", next_word: "askai", right_app: null, sort_tasks: "mafoh", prompt_sale: "chats", voice_caption: "askai",
  brief: "askai", catch_drafts: "askai", checker: "records", safe_data: "askai", studio_offer: "studio", busy_morning: "askai", workshop: "mafoh",
};
/** Apps that belong to a mission besides its entry app. */
const ALSO: Partial<Record<MissionType, AppId[]>> = { prompt_sale: ["askai"], checker: ["stock"] };

export function MissionStage({ v, biz, onFinish }: { v: MissionView; biz: PhoneBusiness; onFinish: (r: MissionResult | null) => void }) {
  const [phase, setPhase] = useState<Phase>("brief");
  const [app, setApp] = useState<AppId | null>("mafoh");
  const [st, setSt] = useState<St>({});
  const [res, setRes] = useState<MissionResult | null>(null);
  const [err, setErr] = useState("");
  const [shown, setShown] = useState(v.progress.shownHow);
  const [note, setNote] = useState<{ text: string; head?: string; warn?: boolean } | null>(null);
  const [cele, setCele] = useState<CelebrateProps | null>(null);
  const set = useCallback((p: St) => setSt((x) => ({ ...x, ...p })), []);
  const entry = ENTRY[v.type];
  const passedBefore = v.progress.best >= v.rules.minStars;

  const submit = async (answers: unknown) => {
    setPhase("busy"); setErr("");
    const r = await submitMissionAction(v.id, answers);
    if ("error" in r) { setErr(r.error); setPhase("play"); return; }
    setRes(r); setApp(null); setPhase("after");
  };
  const after = useMemo<Banner[] | null>(() => (phase === "after" && res ? res.phone.map((x) => ({ app: x.app, who: x.who === "You" ? "You sent" : x.who, text: x.text, tone: x.tone })) : null), [phase, res]);
  const toScore = useCallback(() => {
    setPhase("score"); setApp("mafoh");
    if (!res) return;
    if (!res.passed) { playSound("soft"); return; }
    const x = res.xp;
    if (res.firstPass && (x?.badges.length || x?.rankUp)) setCele({ tier: "medium", title: "Mission passed", sub: res.wentWell, stars: res.stars, xp: x, onClose: () => setCele(null) });
    else setCele({ tier: "small", title: res.firstPass ? "Mission passed" : res.headline, sub: res.stars === 3 ? "3 stars" : undefined, xp: x, onClose: () => setCele(null) });
  }, [res]);
  const play = useConsequences(after, toScore);

  const open = (id: AppId | null) => {
    if (phase !== "play") { if (id === null && phase === "score") return; setApp(id); return; }
    if (v.type === "right_app" && id && id !== "mafoh") return pickRightApp(id);
    setApp(id);
  };

  /* right_app: the app the learner opens is the answer */
  const jobs = (v.responses.jobs as [string, string[], string][] | undefined) ?? [];
  const pickRightApp = (id: AppId) => {
    const a = (st.a as string[]) ?? [];
    if (!["askai", "studio", "phone"].includes(id)) { setNote({ text: "For these jobs, choose Ask AI, Studio or Calls.", warn: true }); return; }
    const next = [...a, id];
    set({ a: next });
    playSound("pop");
    if (next.length >= jobs.length) { setNote(null); void submit(next); return; }
    setNote({ head: `Job ${next.length + 1} of ${jobs.length}`, text: jobs[next.length][0] });
  };

  const start = () => {
    setSt({}); setRes(null); setErr("");
    setPhase("play");
    if (v.type === "right_app") { setApp(null); setNote({ head: `Job 1 of ${jobs.length}`, text: jobs[0]?.[0] ?? "" }); }
    else { setApp(entry === "mafoh" ? "mafoh" : null); setNote(entry && entry !== "mafoh" ? { head: "Your mission", text: `Open ${appInfo(entry).name} to begin.` } : null); }
  };

  let screen: React.ReactNode = null;
  if (phase === "brief") screen = <Brief v={v} shown={shown} passedBefore={passedBefore} onStart={start} onSkip={passedBefore ? () => onFinish(null) : undefined} />;
  else if (phase === "score" && res) {
    screen = (
      <ScoreCard r={res} title={v.title} showMeSteps={v.showMe.steps} shown={shown}
        onShowMe={async () => { await showMeAction(v.id); setShown(true); }}
        onRetry={() => { setPhase("brief"); setApp("mafoh"); }}
        onNext={() => onFinish(res)} nextLabel="Finish the lesson" />
    );
  } else if (phase === "busy") screen = <AppFrame id="mafoh" title="Mafoh" sub="Checking your work" tone="light"><p className="lp-muted" style={{ textAlign: "center", marginTop: 40 }}>Checking your work...</p></AppFrame>;
  else if (phase === "play" && app) {
    const mine = app === entry || (ALSO[v.type] ?? []).includes(app);
    screen = mine ? <Play v={v} app={app} st={st} set={set} setApp={setApp} submit={submit} shown={shown} /> : (
      <AppFrame id={app} onBack={() => setApp(null)}>
        <div className="lp-card"><strong>Nothing new here right now</strong><small>{entry ? `Your mission is in ${appInfo(entry).name}.` : "Choose Ask AI, Studio or Calls for each job."}</small></div>
        {entry && <button type="button" className="lp-btn" onClick={() => setApp(entry)}>Open {appInfo(entry).name}</button>}
      </AppFrame>
    );
  }
  const overlay = phase === "play" && !app && note ? note : null;
  const label = phase === "score" ? `Mission: ${v.title}, your result` : `Mission: ${v.title}`;

  return (
    <>
      <MissionPhone biz={biz} app={app} onApp={open} label={label} banner={play?.banner ?? null} badges={phase === "play" && entry ? { [entry]: 1 } : undefined} overlay={overlay && <JobBar note={overlay} />}>
        {screen}
      </MissionPhone>
      {err && <p className="err" role="alert" style={{ textAlign: "center" }}>{err}</p>}
      {play && <div className="row" style={{ justifyContent: "center" }}><button type="button" className="btn btn-ghost btn-sm" onClick={play.skip}>Skip to my result</button></div>}
      {cele && <Celebration {...cele} />}
    </>
  );
}

/** The job or nudge shown over the home screen (rendered into the phone by CSS position). */
function JobBar({ note }: { note: { text: string; head?: string; warn?: boolean } }) {
  return <div className={`lp-job${note.warn ? " note" : ""}`} role="status">{note.head && <small>{note.head}</small>}{note.text}</div>;
}

function Brief({ v, shown, passedBefore, onStart, onSkip }: { v: MissionView; shown: boolean; passedBefore: boolean; onStart: () => void; onSkip?: () => void }) {
  return (
    <AppFrame id="mafoh" title="Mafoh" sub={`Mission · ${v.title}`} tone="light"
      foot={<>
        <button type="button" className="lp-btn block" onClick={onStart}>{v.progress.tries ? "Start again" : "Start the mission"}</button>
        {onSkip && <button type="button" className="lp-btn ghost block" onClick={onSkip}>I&apos;ve done it, finish the lesson</button>}
      </>}>
      <div className="lp-brief">
        <span className="lp-muted">{v.note}</span>
        <strong style={{ fontSize: 15 }}>{v.goal}</strong>
        <ol>{v.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <div className="lp-card"><small>To pass</small><strong>{v.successText}</strong><small>Take as many tries as you like.</small></div>
        {passedBefore && <div className="lp-card"><small>Your best</small><strong>{v.progress.best} of 3 stars</strong></div>}
        {shown && <div className="lp-hint"><span><b>Here&apos;s how</b>{v.showMe.steps.map((s, i) => <span key={i} className="lp-step">{i + 1}. {s}</span>)}</span></div>}
      </div>
    </AppFrame>
  );
}

interface PlayProps { v: MissionView; app: AppId; st: St; set: (p: St) => void; setApp: (a: AppId | null) => void; submit: (a: unknown) => void; shown: boolean }

function Play(p: PlayProps) {
  switch (p.v.type) {
    case "myth_fact": return <MythFact {...p} />;
    case "next_word": return <NextWord {...p} />;
    case "sort_tasks": return <SortTasks {...p} />;
    case "prompt_sale": return p.app === "chats" ? <SaleChat {...p} /> : <PromptSale {...p} />;
    case "voice_caption": return <VoiceCaption {...p} />;
    case "brief": return <BriefMission {...p} />;
    case "catch_drafts": return <CatchDrafts {...p} />;
    case "checker": return p.app === "stock" ? <StoreRef {...p} /> : <Checker {...p} />;
    case "safe_data": return <SafeData {...p} />;
    case "studio_offer": return <StudioOffer {...p} />;
    case "busy_morning": return <BusyMorning {...p} />;
    default: return <AppFrame id="mafoh"><button type="button" className="lp-btn" onClick={() => p.submit({})}>Finish</button></AppFrame>;
  }
}

/* ---------- L1-01 Myth or fact (Doochat) ---------- */
function MythFact({ v, st, set, setApp, submit }: PlayProps) {
  const R = v.responses as { who: string; claims: [string, string, string][] };
  const a = (st.a as string[]) ?? [];
  const cur = R.claims[a.length];
  const pick = (x: "myth" | "fact") => set({ a: [...a, x] });
  return (
    <AppFrame id="chats" title={R.who} sub="Your staff · online" onBack={() => setApp(null)}
      foot={cur ? (
        <div className="lp-row" style={{ flexWrap: "nowrap" }}>
          <button type="button" className="lp-btn coral" style={{ flex: 1 }} onClick={() => pick("myth")}>Myth</button>
          <button type="button" className="lp-btn mint" style={{ flex: 1 }} onClick={() => pick("fact")}>Fact</button>
        </div>
      ) : (
        <div className="lp-row" style={{ flexWrap: "nowrap" }}>
          <button type="button" className="lp-btn ghost" onClick={() => set({ a: a.slice(0, -1) })}>Change my last</button>
          <button type="button" className="lp-btn" style={{ flex: 1 }} onClick={() => submit(a)}>Send my answers</button>
        </div>
      )}>
      <Bubble side="in" who={R.who}>Oga, I have some worries about this AI thing. Can I ask you?</Bubble>
      {R.claims.slice(0, a.length + 1).map((c, i) => (
        <div key={i} className="stack" style={{ gap: 6 }}>
          <Bubble side="in" who={R.who}>{c[0]} Is that true?</Bubble>
          {a[i] && <Bubble side="out">{a[i] === "myth" ? "That one is a myth." : "That one is a fact."}</Bubble>}
        </div>
      ))}
      <span className="lp-muted" style={{ textAlign: "center" }}>{Math.min(a.length, R.claims.length)} of {R.claims.length} answered</span>
    </AppFrame>
  );
}

/* ---------- L1-02 Next-word game (Ask AI) ---------- */
function NextWord({ v, st, set, setApp, submit }: PlayProps) {
  const R = v.responses as { who: string; ask: string; starts: { words: string; guesses: [string, number][]; reply: string }[] };
  const tries = (st.tries as number[]) ?? [];
  const picking = !tries.length || !!st.picking;
  const s = R.starts[tries[tries.length - 1]];
  return (
    <AppFrame id="askai" sub="Start the reply, AI guesses the rest" onBack={() => setApp(null)}
      foot={!picking && st.typed ? (
        <div className="lp-row" style={{ flexWrap: "nowrap" }}>
          {tries.length < 3 && <button type="button" className="lp-btn ghost" onClick={() => set({ picking: true })}>Try another start</button>}
          <button type="button" className="lp-btn" style={{ flex: 1 }} onClick={() => submit(tries)}>Send to {R.who}</button>
        </div>
      ) : undefined}>
      <div className="lp-card"><small>From Doochat · {R.who}</small><span>{R.ask}</span></div>
      {picking ? (
        <>
          <strong>Choose the first words of your reply</strong>
          <div className="stack" style={{ gap: 6 }}>
            {R.starts.map((x, i) => <button key={i} type="button" className="lp-chip" disabled={tries.includes(i)} onClick={() => set({ tries: [...tries, i], picking: false, typed: false })}>&quot;{x.words}...&quot;{tries.includes(i) ? " (tried)" : ""}</button>)}
          </div>
          <span className="lp-muted">Try {tries.length + 1} of 3</span>
        </>
      ) : s && (
        <>
          <div className="lp-me">{s.words}...</div>
          <div className="lp-card"><small>Ask AI&apos;s top 3 guesses for the next word</small>
            {s.guesses.map(([w, pc]) => <div key={w} className="lp-guess"><span>&quot;{w}&quot;</span><i><b style={{ width: `${pc}%` }} /></i><span>{pc}%</span></div>)}
          </div>
          <div className="lp-ai"><b>Ask AI</b><WordByWord key={tries.length} text={s.reply} onDone={() => set({ typed: true })} /></div>
        </>
      )}
    </AppFrame>
  );
}

/* ---------- L1-04 Sort the week (Mafoh) ---------- */
function SortTasks({ v, st, set, submit }: PlayProps) {
  const R = v.responses as { tasks: [string, string[], boolean][] };
  const a = (st.a as Record<number, string>) ?? {};
  const all = R.tasks.every((_, i) => a[i]);
  return (
    <AppFrame id="mafoh" title="Mafoh" sub="Sort your week" tone="light"
      foot={<button type="button" className="lp-btn block" disabled={!all} onClick={() => submit(R.tasks.map((_, i) => a[i]))}>{all ? "See my week" : `${Object.keys(a).length} of ${R.tasks.length} sorted`}</button>}>
      {R.tasks.map((t, i) => (
        <div key={i} className="lp-card">
          <span>{t[0]}</span>
          <div className="lp-seg" role="group" aria-label={t[0]}>
            {([["give", "Give to AI"], ["with", "Do with AI"], ["keep", "Keep"]] as const).map(([k, lb]) => <button key={k} type="button" aria-pressed={a[i] === k} onClick={() => set({ a: { ...a, [i]: k } })}>{lb}</button>)}
          </div>
        </div>
      ))}
    </AppFrame>
  );
}

/* ---------- L1-05 Reply that sells (Doochat then Ask AI) ---------- */
function SaleChat({ v, st, setApp }: PlayProps) {
  const R = v.responses as { who: string; ask: string };
  return (
    <AppFrame id="chats" title={R.who} sub="Customer · online" onBack={() => setApp(null)}
      foot={<button type="button" className="lp-btn block" onClick={() => setApp("askai")}>{st.reply ? "Back to Ask AI" : "Draft a reply with Ask AI"}</button>}>
      <Bubble side="in" who={R.who}>{R.ask}</Bubble>
    </AppFrame>
  );
}

function useAsk(v: MissionView) {
  return async (prompt: string, scripted: string) => {
    if (!v.liveAskAi) return scripted;
    const r = await askAiAction(v.id, prompt);
    return r.live ? r.text : scripted;
  };
}

function PromptSale({ v, st, set, setApp, submit, shown }: PlayProps) {
  const R = v.responses as { who: string; ask: string; replies: Record<string, string> };
  const ask = useAsk(v);
  const prompt = (st.prompt as string) ?? "";
  const reply = st.reply as string | undefined;
  const go = async () => {
    const r = scorePrompt({ prompt, products: v.items.map((i) => i.n), bizName: v.bizName, customers: [R.who] });
    set({ busy: true, reply: undefined, typed: false });
    set({ reply: await ask(prompt, R.replies[r.tier]), busy: false });
  };
  return (
    <AppFrame id="askai" sub={`Reply to ${R.who}`} onBack={() => setApp("chats")}
      foot={reply && st.typed ? (
        <div className="lp-row" style={{ flexWrap: "nowrap" }}>
          <button type="button" className="lp-btn ghost" onClick={() => set({ reply: undefined })}>Change my prompt</button>
          <button type="button" className="lp-btn" style={{ flex: 1 }} onClick={() => submit({ prompt })}>Send to {R.who}</button>
        </div>
      ) : !reply ? (
        <>
          <textarea className="lp-input" value={prompt} maxLength={600} placeholder="Tell Ask AI what to write..." aria-label="Your prompt" onChange={(e) => set({ prompt: e.target.value })} />
          <div className="lp-row" style={{ flexWrap: "nowrap" }}>
            {shown && v.showMe.example && <button type="button" className="lp-btn ghost" onClick={() => set({ prompt: v.showMe.example })}>Use the example</button>}
            <button type="button" className="lp-btn" style={{ flex: 1 }} disabled={prompt.trim().length < 3 || !!st.busy} onClick={go}>Ask</button>
          </div>
        </>
      ) : undefined}>
      <div className="lp-card"><small>From Doochat · {R.who}</small><span>{R.ask}</span></div>
      {!reply && <span className="lp-muted">Tip: say what to write, add a detail, and say how it should sound.</span>}
      {reply && <div className="lp-me">{prompt}</div>}
      {reply && <div className="lp-ai"><b>Ask AI</b><WordByWord text={reply} onDone={() => set({ typed: true })} /></div>}
    </AppFrame>
  );
}

/* ---------- L1-06 Your voice (Ask AI) ---------- */
const EDIT: Record<string, (c: string, v: MissionView) => string> = {
  "Make it shorter": (c) => c.split(/(?<=[.!?])\s/)[0],
  "Add the price": (c, v) => (c.includes("₦") ? c : `${c} Only ${naira(v.items[0]?.p ?? 0)}.`),
  "End with a question": (c) => `${c.replace(/[.!]$/, "")}. Who wants one?`,
  "Make it warmer": (c) => `Hello family! ${c}`,
};
function VoiceCaption({ v, st, set, setApp, submit, shown }: PlayProps) {
  const R = v.responses as { examples: string[]; captions: Record<string, string>; edits: string[] };
  const ask = useAsk(v);
  const prompt = (st.prompt as string) ?? "";
  const attached = !!st.attached;
  const edits = (st.edits as string[]) ?? [];
  const cap = st.cap as string | undefined;
  const go = async () => {
    const r = scorePrompt({ prompt, products: v.items.map((i) => i.n), bizName: v.bizName, needExample: true });
    const parts = [r.task, r.context, r.format, attached || r.example].filter(Boolean).length;
    set({ busy: true });
    set({ cap: await ask(attached ? `${prompt}\n\nMy past replies:\n${R.examples.join("\n")}` : prompt, R.captions[parts >= 3 ? "strong" : parts >= 2 ? "okay" : "weak"]), busy: false });
  };
  return (
    <AppFrame id="askai" sub="A caption in your voice" onBack={() => setApp(null)}
      foot={cap ? (
        <>
          <div className="lp-row">{R.edits.map((e) => <button key={e} type="button" className="lp-chip" aria-pressed={edits.includes(e)} disabled={edits.includes(e)} onClick={() => set({ edits: [...edits, e], cap: (EDIT[e] ?? ((c: string) => c))(cap, v) })}>{e}</button>)}</div>
          <button type="button" className="lp-btn block" onClick={() => submit({ prompt, attached, edits })}>Post to Social media</button>
        </>
      ) : (
        <>
          <textarea className="lp-input" value={prompt} maxLength={600} placeholder="Ask for a caption..." aria-label="Your prompt" onChange={(e) => set({ prompt: e.target.value })} />
          <div className="lp-row" style={{ flexWrap: "nowrap" }}>
            {shown && v.showMe.example && <button type="button" className="lp-btn ghost" onClick={() => set({ prompt: v.showMe.example, attached: true })}>Use the example</button>}
            <button type="button" className="lp-btn" style={{ flex: 1 }} disabled={prompt.trim().length < 3 || !!st.busy} onClick={go}>Write it</button>
          </div>
        </>
      )}>
      <button type="button" className="lp-chip" aria-pressed={attached} onClick={() => set({ attached: !attached })}>{attached ? "2 past replies attached from Files" : "Attach my past replies from Files"}</button>
      {attached && R.examples.map((x) => <div key={x} className="lp-card"><small>Past reply</small>{x}</div>)}
      {cap && <><div className="lp-me">{prompt}</div><div className="lp-ai"><b>Ask AI</b>{cap}</div>{edits.map((e) => <div key={e} className="lp-me">{e}</div>)}<span className="lp-muted">Ask for 2 changes, then post.</span></>}
    </AppFrame>
  );
}

/* ---------- L1-07 Business card for AI (Ask AI) ---------- */
function BriefMission({ v, st, set, setApp, submit }: PlayProps) {
  const R = v.responses as { parts: [string, string][]; questions: [string, string][] };
  const parts = (st.parts as string[]) ?? [];
  const on = !!st.on;
  return (
    <AppFrame id="askai" sub="My business brief" onBack={() => setApp(null)}
      foot={<button type="button" className="lp-btn block" disabled={!parts.length} onClick={() => submit({ parts, on })}>Answer the {R.questions.length} customers</button>}>
      <strong>What should Ask AI know about {v.bizName}?</strong>
      <div className="stack" style={{ gap: 6 }}>{R.parts.map(([k, lb]) => <button key={k} type="button" className="lp-chip good" aria-pressed={parts.includes(k)} onClick={() => set({ parts: parts.includes(k) ? parts.filter((x) => x !== k) : [...parts, k] })}>{lb}</button>)}</div>
      <label className="lp-switch"><span>Use my brief in every chat</span><input type="checkbox" checked={on} onChange={(e) => set({ on: e.target.checked })} /></label>
      <div className="lp-card"><small>Waiting in Doochat</small>{R.questions.map((q) => <span key={q[0]}><b>{q[0]}:</b> {q[1]}</span>)}</div>
    </AppFrame>
  );
}

/* ---------- L1-08 Catch it before it sends (Ask AI drafts) ---------- */
function CatchDrafts({ v, st, set, setApp, submit }: PlayProps) {
  const R = v.responses as { drafts: [string, string][] };
  const a = (st.a as Record<number, string>) ?? {};
  const all = R.drafts.every((_, i) => a[i]);
  return (
    <AppFrame id="askai" sub="Drafts waiting to send" onBack={() => setApp(null)}
      foot={<button type="button" className="lp-btn block" disabled={!all} onClick={() => submit(R.drafts.map((_, i) => a[i]))}>{all ? "Done, send the good ones" : `${Object.keys(a).length} of ${R.drafts.length} checked`}</button>}>
      <span className="lp-muted">Check prices with your list, promises with your rules, and every remark for fairness.</span>
      {R.drafts.map((d, i) => (
        <div key={i} className={`lp-card${a[i] ? " sel" : ""}`}>
          <small>To {d[0]}</small><span>{d[1]}</span>
          <div className="lp-seg" role="group" aria-label={`Draft to ${d[0]}`}>
            {([["send", "Send"], ["fix", "Fix"], ["block", "Block"]] as const).map(([k, lb]) => <button key={k} type="button" aria-pressed={a[i] === k} onClick={() => set({ a: { ...a, [i]: k } })}>{lb}</button>)}
          </div>
        </div>
      ))}
    </AppFrame>
  );
}

/* ---------- L1-09 Checker (Files, with Store to compare) ---------- */
function Checker({ v, st, set, setApp, submit }: PlayProps) {
  const L = v.checker!;
  const m = (st.m as string[]) ?? [];
  const tog = (id: string) => set({ m: m.includes(id) ? m.filter((x) => x !== id) : [...m, id] });
  return (
    <AppFrame id="records" title="Files" sub="Made by Ask AI. Check before sending" onBack={() => setApp(null)}
      foot={<div className="lp-row" style={{ flexWrap: "nowrap" }}>
        <button type="button" className="lp-btn ghost" onClick={() => setApp("stock")}>Open Store</button>
        <button type="button" className="lp-btn" style={{ flex: 1 }} onClick={() => submit(m)}>Send the corrected invoice</button>
      </div>}>
      <span className="lp-muted">Tap every line that is wrong.</span>
      <strong>Price list</strong>
      {L.list.map((x) => <button key={x.id} type="button" className="lp-line" aria-pressed={m.includes(x.id)} onClick={() => tog(x.id)}>{x.text}</button>)}
      <strong>Invoice for Chinedu Okafor</strong>
      {L.invoice.map((x) => <button key={x.id} type="button" className="lp-line" aria-pressed={m.includes(x.id)} onClick={() => tog(x.id)}>{x.text}</button>)}
    </AppFrame>
  );
}
function StoreRef({ v, setApp }: PlayProps) {
  return (
    <AppFrame id="stock" title="Store" sub="Your real prices" onBack={() => setApp("records")} foot={<button type="button" className="lp-btn block" onClick={() => setApp("records")}>Back to Files</button>}>
      {v.items.slice(0, 8).map((i) => <div key={i.n} className="lp-line" style={{ cursor: "default" }}><span>{i.n}</span><strong>{naira(i.p)}</strong></div>)}
      <div className="lp-card"><small>Order from Chinedu Okafor</small>2 × {v.items[0]?.n}</div>
    </AppFrame>
  );
}

/* ---------- L1-10 Safe or not (Ask AI) ---------- */
function SafeData({ v, st, set, setApp, submit }: PlayProps) {
  const R = v.responses as { chips: [string, string][] };
  const a = (st.a as boolean[]) ?? R.chips.map(() => false);
  return (
    <AppFrame id="askai" sub="Delivery reminder for Emeka" onBack={() => setApp(null)}
      foot={<button type="button" className="lp-btn block" onClick={() => submit(a)}>Send the request to Ask AI</button>}>
      <div className="lp-me">Write a short delivery reminder for my customer Emeka.</div>
      <strong>Which details will you give Ask AI?</strong>
      <span className="lp-muted">Tap to include. Leave out what AI does not need.</span>
      <div className="stack" style={{ gap: 6 }}>{R.chips.map((c, i) => <button key={i} type="button" className="lp-chip good" aria-pressed={a[i]} onClick={() => set({ a: a.map((x, j) => (j === i ? !x : x)) })}>{c[0]}</button>)}</div>
    </AppFrame>
  );
}

/* ---------- L1-11 Make a weekend offer (Studio) ---------- */
function StudioOffer({ v, st, set, setApp, submit }: PlayProps) {
  const product = (st.product as number) ?? -1;
  const price = !!st.price, brand = !!st.brand, flyer = !!st.flyer, video = !!st.video;
  const item = v.items[product];
  const bg = brand ? "linear-gradient(160deg,#FF5B3A,#3C2E8A)" : "linear-gradient(160deg,#9A9AA8,#55566A)";
  return (
    <AppFrame id="studio" sub="Weekend offer" onBack={() => setApp(null)}
      foot={<button type="button" className="lp-btn block" disabled={!flyer && !video} onClick={() => submit({ product, price, brand, flyer, video, posted: true })}>Post to Social media</button>}>
      <strong>1. Pick a product</strong>
      <div className="lp-row">{v.items.slice(0, 4).map((x, i) => <button key={x.n} type="button" className="lp-chip" aria-pressed={product === i} onClick={() => set({ product: i })}>{x.n}</button>)}</div>
      <strong>2. Style</strong>
      <label className="lp-switch"><span>Show the price</span><input type="checkbox" checked={price} onChange={(e) => set({ price: e.target.checked })} /></label>
      <label className="lp-switch"><span>Use my brand colours</span><input type="checkbox" checked={brand} onChange={(e) => set({ brand: e.target.checked })} /></label>
      <strong>3. Make it</strong>
      <div className="lp-row" style={{ flexWrap: "nowrap" }}>
        <button type="button" className="lp-btn ghost" style={{ flex: 1 }} disabled={product < 0} onClick={() => set({ flyer: true })}>{flyer ? "Flyer made" : "Make a flyer"}</button>
        <button type="button" className="lp-btn ghost" style={{ flex: 1 }} disabled={product < 0} onClick={() => set({ video: true })}>{video ? "Video made" : "Make a 15s video"}</button>
      </div>
      {(flyer || video) && item && (
        <div className="lp-tile" style={{ background: bg }}>
          {video && <span className="play" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M8 5l11 7-11 7z" fill="#fff" /></svg></span>}
          <small>Weekend offer</small><strong>{item.n}</strong>{price && <em>{naira(item.p)}</em>}<small>{v.bizName}</small>
        </div>
      )}
    </AppFrame>
  );
}

/* ---------- L1-12 A day with AI (Ask AI) ---------- */
function BusyMorning({ v, st, set, setApp, submit }: PlayProps) {
  const R = v.responses as { jobs: [string, string][]; saved: [string, string][] };
  const a = (st.a as { saved?: string; prompt?: string }[]) ?? [];
  const i = a.length;
  const job = R.jobs[i];
  const own = (st.own as string) ?? "";
  const doJob = (x: { saved?: string; prompt?: string }) => set({ a: [...a, x], own: "" });
  const finish = () => submit(R.jobs.map((_, k) => a[k] ?? {}));
  return (
    <AppFrame id="askai" sub={job ? `Job ${i + 1} of ${R.jobs.length}` : "Morning done"} onBack={() => setApp(null)}
      foot={job ? (
        <>
          <textarea className="lp-input" style={{ minHeight: 48 }} value={own} maxLength={400} placeholder="Or write your own prompt..." aria-label="Your own prompt" onChange={(e) => set({ own: e.target.value })} />
          <div className="lp-row" style={{ flexWrap: "nowrap" }}>
            {i > 0 && <button type="button" className="lp-btn ghost" onClick={finish}>Finish now</button>}
            <button type="button" className="lp-btn" style={{ flex: 1 }} disabled={own.trim().length < 3} onClick={() => doJob({ prompt: own })}>Use my prompt</button>
          </div>
        </>
      ) : <button type="button" className="lp-btn block" onClick={finish}>See my morning</button>}>
      {job ? (
        <>
          <div className="lp-card"><small>Next job</small><strong>{job[0]}</strong></div>
          <strong>My saved prompts</strong>
          {R.saved.map(([k, t]) => <button key={k} type="button" className="lp-chip" onClick={() => doJob({ saved: k })}>{t}</button>)}
        </>
      ) : <div className="lp-card"><strong>All {R.jobs.length} jobs handled</strong><small>Tap below to see how long your morning took.</small></div>}
      {a.length > 0 && <span className="lp-muted">{a.length} of {R.jobs.length} jobs done</span>}
    </AppFrame>
  );
}
