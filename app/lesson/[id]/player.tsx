"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh, Icon } from "@mafoh/ui";
import { naira } from "@mafoh/shared/format";
import { BUSINESS_SAMPLES } from "@mafoh/funnel/content";
import { HUNT, PCHIPS, PRACTISE, PROMPTS, SIMTASK, SORTS, XRAY, type SortKey } from "@mafoh/learning/content";
import { answerAction, finishLessonAction, progressAction } from "../../actions/learn";
import { Celebration } from "@mafoh/ui/celebrate";
import type { MissionView } from "@mafoh/missions/server";
import type { MissionResult } from "@mafoh/missions/types";
import type { PhoneBusiness } from "@mafoh/ui/phone/pieces";
import { MissionStage } from "./mission";
import { WorkshopStage } from "./workshop";
import { VideoStep, type Seg } from "./video";
import { CareerLab } from "../../components/career-lab";
import { CAREER_AGENTS } from "@mafoh/career/agents";
import type { CareerAgentId } from "@mafoh/career/content";
import type { WorkWorld } from "@mafoh/career/world";

const STEPN = ["Learn", "Remember", "Practise", "Lab", "Simulate"];
const STEPM = ["Learn", "Remember", "Mission"];
interface LessonInfo { id: string; title: string; mins: number; lab: string; order: number; level: string; levelN: number; count: number; next: string | null; habit?: string | null; outcome?: string | null; missionId?: string | null }
interface Q { id: string; text: string; options: string[]; tsS: number; segmentId: string | null }

const Feedback = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => (
  <div className={`feedback ${ok ? "" : "warn"}`}><Foh mood={ok ? "cheering" : "reassuring"} size={40} /><span>{children}</span></div>
);
const Chip = ({ t }: { t: string }) => <span className="chip lilac" style={{ alignSelf: "flex-start" }}>{t}</span>;
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;


function Sorter({ k, label, onDone }: { k: SortKey; label: string; onDone: () => void }) {
  const D = SORTS[k];
  const [st, setSt] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const all = D.items.every((_, j) => st[j] != null);
  const right = D.items.filter((it, j) => st[j] === it[1]).length;
  return (
    <>
      <Chip t={label} /><h2 style={{ fontSize: 22 }}>{D.title}</h2><p className="soft">{D.sub}</p>
      {D.items.map((it, j) => (
        <div key={j} className={`task ${checked ? (st[j] === it[1] ? "right" : "wrong") : ""}`}>
          <p>{it[0]}</p>
          <div className="seg" role="group" aria-label={it[0]}>{D.labels.map((lb, v) => <button key={lb} aria-pressed={st[j] === v} onClick={() => { setSt({ ...st, [j]: v }); setChecked(false); }}>{lb}</button>)}</div>
        </div>
      ))}
      {checked && <Feedback ok={right === D.items.length}>{right} of {D.items.length} right.{right < D.items.length ? " Change the yellow ones and check again." : ""}</Feedback>}
      {checked && right === D.items.length
        ? <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={onDone}>Continue</button>
        : <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={!all} onClick={() => setChecked(true)}>Check my answers</button>}
    </>
  );
}

export function LessonPlayer(p: {
  lesson: LessonInfo; def: { pv: string | null; sim: string | null }; segments: Seg[]; questions: Q[];
  progress: { step: number; videoPosS: number; done: boolean }; biz: { name: string; type: number };
  opps: { id: string; title: string; impact: string; effort: string }[]; timeAnswers: number[]; timeOther: string;
  ran: Record<string, { score: number }>; agentTitles: Record<string, { title: string; short: string }>;
  mission?: MissionView | null; phoneBiz?: PhoneBusiness | null;
  career?: { world: WorkWorld; csim: CareerAgentId | null; opps: { id: string; title: string; impact: string; effort: string }[] } | null;
}) {
  const router = useRouter();
  const { lesson: l } = p;
  const [step, setStep] = useState(p.progress.done ? 0 : Math.min(p.progress.step, 4));
  const [watched, setWatched] = useState(p.progress.step > 0 || p.progress.done);
  const [from, setFrom] = useState(p.progress.videoPosS);
  const [qi, setQi] = useState(0);
  const [qres, setQres] = useState<{ pick: number; correct: boolean; explanation: string; tsS: number } | null>(null);
  const [lab, setLab] = useState<Record<string, unknown>>({});
  const [practise, setPractise] = useState<number | null>(null);
  const [simt, setSimt] = useState(false);
  const [done, setDone] = useState<{ next: string | null; xp?: MissionResult["xp"]; level?: MissionResult["levelDone"]; stars?: number } | null>(null);
  const isMission = l.lab === "mission" && !!p.mission && !!p.phoneBiz;
  const C = p.career ?? null;
  const [labErr, setLabErr] = useState("");

  const prod = BUSINESS_SAMPLES[p.biz.type]?.prod ?? "your best-selling item";
  const fill = (s: string) => s.replace(/\{biz\}/g, p.biz.name).replace(/\{prod\}/g, prod).replace(/\{Prod\}/g, prod.charAt(0).toUpperCase() + prod.slice(1));
  const go = (n: number) => { setStep(n); progressAction(l.id, n); };
  const set = (k: string, v: unknown) => setLab((x) => ({ ...x, [k]: v }));
  // Question timestamps point into the main video; when a backup plays instead, rewatch from its start.
  const fromThisVideo = (q: Q) => !!p.segments[0] && q.segmentId === p.segments[0].id;

  let body: React.ReactNode = null;
  if (step === 0) {
    body = (
      <>
        <Chip t="Learn" />
        <VideoStep segs={p.segments} mins={l.mins} from={from} onWatched={() => setWatched(true)} onPos={(s) => { if (s % 10 === 0) progressAction(l.id, 0, s); }} />
        <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={!watched} onClick={() => go(1)}>Continue</button>
      </>
    );
  } else if (step === 1) {
    const q = p.questions[qi];
    if (!q) body = <><Chip t="Remember" /><p className="soft">No questions for this part yet.</p><button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={() => go(2)}>Continue</button></>;
    else {
      const rot = l.order % q.options.length;
      const idx = q.options.map((_, j) => (j + rot) % q.options.length);
      body = (
        <>
          <Chip t="Remember" />
          <span className="soft small">{fromThisVideo(q) ? `From the video at ${fmt(q.tsS)}` : "From the video"}{p.questions.length > 1 ? ` · question ${qi + 1} of ${p.questions.length}` : ""}</span>
          <h2 style={{ fontSize: 22 }}>{q.text}</h2>
          <div className="stack" style={{ gap: 10 }}>
            {idx.map((j) => (
              <button key={j} className={`opt ${qres && qres.pick === j ? (qres.correct ? "right" : "wrong") : ""}`} disabled={!!qres?.correct}
                onClick={async () => { const r = await answerAction(l.id, q.id, j); if ("correct" in r) setQres({ pick: j, correct: r.correct, explanation: r.explanation, tsS: r.tsS }); }}>
                <span className="dot" />{q.options[j]}
              </button>
            ))}
          </div>
          {qres && (qres.correct ? (
            <>
              <Feedback ok>That&apos;s it. Nicely remembered.</Feedback>
              <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={() => { setQres(null); if (qi + 1 < p.questions.length) setQi(qi + 1); else go(2); }}>Continue</button>
            </>
          ) : (
            <>
              <Feedback ok={false}>Not quite. {qres.explanation} Have another go.</Feedback>
              <button className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => { setFrom(fromThisVideo(q) ? Math.max(0, qres.tsS - 15 - p.segments[0].startS) : 0); setQres(null); setStep(0); }}>Rewatch this part</button>
            </>
          ))}
        </>
      );
    }
  } else if (step >= 2 && isMission) {
    const Stage = p.mission!.type === "workshop" ? WorkshopStage : MissionStage;
    body = (
      <Stage v={p.mission!} biz={p.phoneBiz!} onFinish={async (r) => {
        const x = await finishLessonAction(l.id, r ? Math.min(60, 10 + r.stars * 10) : 0);
        if ("ok" in x) setDone({ next: x.next ?? null, xp: x.xp ?? r?.xp, level: r?.levelDone ?? x.levelDone ?? null, stars: r?.stars });
      }} />
    );
  } else if (step === 2) {
    if (l.level === "L2") body = <Sorter k="flow" label="Practise" onDone={() => go(3)} />;
    else {
      const P = PRACTISE[l.order % PRACTISE.length];
      body = (
        <>
          <Chip t="Practise" /><h2 style={{ fontSize: 22 }}>{P.q}</h2>
          <div className="stack" style={{ gap: 10 }}>{P.o.map((o, j) => <button key={j} className={`opt ${practise === j ? (j === P.a ? "right" : "wrong") : ""}`} onClick={() => setPractise(j)}><span className="dot" />{o}</button>)}</div>
          {practise != null && (practise === P.a
            ? <><Feedback ok>Yes. {P.why}</Feedback><button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={() => go(3)}>Continue</button></>
            : <Feedback ok={false}>Look again. {P.why}</Feedback>)}
        </>
      );
    }
  } else if (step === 3) {
    const next = () => go(4);
    if (l.lab === "safe" && C) body = <Sorter k="worksafe" label="Lab" onDone={next} />;
    else if (l.lab === "myths" || l.lab === "safe") body = <Sorter k={l.lab} label="Lab" onDone={next} />;
    else if (l.lab === "csim" && C?.csim) {
      const A = CAREER_AGENTS[C.csim];
      body = (
        <>
          <Chip t={`Lab · ${A.title}`} /><h2 style={{ fontSize: 22 }}>Build it, then watch it work at {C.world.company}</h2>
          <p className="soft">Choose what {A.name} can use and what it must always do. Score 80 or more to pass. A safe set-up that checks before it acts scores best.</p>
          <CareerLab agent={C.csim} world={C.world} passLabel="Finish lesson" onPass={async (_score, cfg) => {
            setLabErr("");
            const r = await finishLessonAction(l.id, Math.min(60, Math.max(5, Math.round((A.before - A.after) / 5))), cfg);
            if ("ok" in r) setDone({ next: r.next ?? null, xp: r.xp ?? undefined, level: r.levelDone ?? null });
            else setLabErr(r.error);
          }} />
          {labErr && <div className="err" role="alert">{labErr}</div>}
        </>
      );
    }
    else if (l.lab === "xray") {
      const pick = lab.x as number | undefined;
      body = (
        <>
          <Chip t="Lab · Model X-ray" /><h2 style={{ fontSize: 22 }}>Guess the next word</h2>
          <p className="soft">AI picks the next word by how likely it is. Which word would AI most likely choose?</p>
          <div className="out">&quot;{XRAY.sentence} ...&quot;</div>
          <div className="stack" style={{ gap: 8 }}>
            {XRAY.words.map(([w, pc], j) => (
              <button key={w} className={`opt ${pick === j ? (j === 0 ? "right" : "wrong") : ""}`} onClick={() => set("x", j)}>
                <span className="dot" /><span style={{ flex: 1 }}>{w}</span>
                {pick != null && <span className="pct"><b style={{ width: pc * 1.2 }} /><span className="small">{pc}%</span></span>}
              </button>
            ))}
          </div>
          {pick != null && <><Feedback ok={pick === 0}>{pick === 0 ? 'Right. "Again" is the most likely word, so AI picks it most often.' : 'AI would most likely pick "again" (62%). It chooses by probability, not by meaning.'}</Feedback><button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={next}>Continue</button></>}
        </>
      );
    } else if (l.lab === "hunt") {
      const f = (lab.f as Record<number, boolean>) ?? {};
      const checked = !!lab.checked;
      const ok = HUNT.claims.every((c, j) => !!f[j] === c[1]);
      body = (
        <>
          <Chip t="Lab · Hallucination hunt" /><h2 style={{ fontSize: 22 }}>Find the false claims</h2><p className="soft">{HUNT.intro}</p>
          <div className="stack" style={{ gap: 8 }}>{HUNT.claims.map((c, j) => <button key={j} className={`claim ${checked ? (!!f[j] === c[1] ? "right" : "wrong") : ""}`} aria-pressed={!!f[j]} onClick={() => setLab({ ...lab, f: { ...f, [j]: !f[j] }, checked: false })}>{c[0]}</button>)}</div>
          {checked && <Feedback ok={ok}>{ok ? "You caught them both. " : "Not all caught yet. "}{HUNT.tip}</Feedback>}
          {checked && ok ? <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={next}>Continue</button> : <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={() => set("checked", true)}>Check</button>}
        </>
      );
    } else if (l.lab === "prompt") {
      const V = PROMPTS[(p.def.pv ?? "restock") as keyof typeof PROMPTS];
      const c = (lab.c as Record<string, boolean>) ?? {};
      const score = Object.values(c).filter(Boolean).length * 25;
      const out = [c.ex ? V.open[2] : c.role ? V.open[1] : V.open[0], c.ctx ? V.mid[1] : V.mid[0], c.fmt ? V.close[1] : V.close[0]].map(fill).join(" ");
      body = (
        <>
          <Chip t="Lab · Prompt lab" /><h2 style={{ fontSize: 22 }}>Make the AI answer better</h2>
          <p className="soft">{fill(V.task)} Add parts to your prompt and watch the answer change.</p>
          <div className="row">{PCHIPS.map(([id, lb, sub]) => <button key={id} className="pick" aria-pressed={!!c[id]} title={sub} onClick={() => set("c", { ...c, [id]: !c[id] })}>{c[id] && <Icon name="check" />}{lb}</button>)}</div>
          <div className="out" aria-live="polite"><span className="over" style={{ display: "block", marginBottom: 4 }}>AI answer</span>{out}</div>
          <div className="stack" style={{ gap: 6 }}><div className="row between"><strong>Prompt score</strong><strong>{score}</strong></div><div className="track mint"><b style={{ width: `${score}%` }} /></div><span className="soft small">Reach 75 or more to finish.</span></div>
          <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={score < 75} onClick={next}>Continue</button>
        </>
      );
    } else if (l.lab === "agent") {
      const tools = (lab.tools as Record<number, boolean>) ?? {};
      const trig = lab.trig as number | undefined;
      const approve = !!lab.approve;
      const ran = !!lab.ran;
      const TRIG = ["New WhatsApp message", "Form is filled", "Every Friday at 5 pm"];
      const TOOLS = ["Check stock sheet", "Reply on WhatsApp", "Update order list", "Issue refunds"];
      const lines = ran ? ["Trigger: " + TRIG[trig ?? 0], `Read message: "Do you have ${prod} in stock?"`, tools[0] ? "Checked stock sheet: 14 in stock" : "No stock tool, so it guessed", tools[1] ? 'Replied on WhatsApp: "Yes, we have it. Want us to keep one for you?"' : "Could not reply: no WhatsApp tool", tools[3] ? (approve ? "Customer asked for a refund: paused and asked you first" : `Customer asked for a refund: refunded ${naira(3500)} without asking you`) : "No refund tool"] : [];
      const good = ran && !(tools[3] && !approve) && tools[0] && tools[1];
      body = (
        <>
          <Chip t="Lab · Agent builder and Control Room" /><h2 style={{ fontSize: 22 }}>Build an agent that handles stock questions</h2>
          <div className="stack" style={{ gap: 8 }}><span className="fl">1. When should it start?</span><div className="row">{TRIG.map((t, j) => <button key={t} className="pick" aria-pressed={trig === j} onClick={() => setLab({ ...lab, trig: j, ran: false })}>{t}</button>)}</div></div>
          <div className="stack" style={{ gap: 8 }}><span className="fl">2. Which tools can it use? (pick 2 or more)</span><div className="row">{TOOLS.map((t, j) => <button key={t} className="pick" aria-pressed={!!tools[j]} onClick={() => setLab({ ...lab, tools: { ...tools, [j]: !tools[j] }, ran: false })}>{tools[j] && <Icon name="check" />}{t}</button>)}</div></div>
          <label className="cb"><input type="checkbox" checked={approve} onChange={(e) => setLab({ ...lab, approve: e.target.checked, ran: false })} /><span>3. Ask me before it sends money or refunds</span></label>
          <div className="err" role="alert">{(lab.err as string) ?? ""}</div>
          <button className="btn btn-secondary" style={{ alignSelf: "flex-start" }} onClick={() => {
            if (trig == null) return set("err", "Choose when it should start.");
            if (Object.values(tools).filter(Boolean).length < 2) return set("err", "Pick at least 2 tools.");
            setLab({ ...lab, ran: true, err: "" });
          }}>Run it in the Control Room</button>
          {ran && (
            <>
              <div className="out stack" style={{ gap: 6 }}><span className="over">Control Room</span>{lines.map((x, j) => <span key={j} className="row nowrap" style={{ gap: 8, ...(/without asking|guessed|Could not/.test(x) ? { color: "var(--error)", fontWeight: 700 } : {}) }}>{j + 1}. {x}</span>)}</div>
              {good ? <><Feedback ok>Your agent did the job and stayed safe. That&apos;s an agent you can trust.</Feedback><button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={next}>Continue</button></>
                : <div className="feedback warn"><Foh mood="oops" size={40} /><span>{tools[3] && !approve ? "Your agent sent money on its own. Turn on approval and run again." : "Your agent needs the stock sheet and WhatsApp tools to do this job. Add them and run again."}</span></div>}
            </>
          )}
        </>
      );
    } else if (l.lab === "pickopp") {
      const first = lab.first as string | undefined;
      body = (
        <>
          <Chip t={C ? "Lab · Career Map" : "Lab · Business Map"} /><h2 style={{ fontSize: 22 }}>Choose your first move</h2><p className="soft">From your {C ? "Career" : "Business"} Map, which opportunity will you work on first?</p>
          <div className="stack" style={{ gap: 8 }}>{p.opps.map((o) => <button key={o.id} className="opt" aria-pressed={first === o.id} onClick={() => set("first", o.id)}><span className="dot" /><span className="stack" style={{ gap: 0 }}><strong>{o.title}</strong><span className="soft small">Impact: {o.impact} · Effort: {o.effort}</span></span></button>)}</div>
          {first && <><Feedback ok>Good choice. You&apos;ll test it in its simulator later in this level.</Feedback><button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={next}>Continue</button></>}
        </>
      );
    } else if (l.lab === "sim" && p.def.sim) {
      const k = p.def.sim, t = p.agentTitles[k];
      const doneRun = !!p.ran[k];
      body = (
        <>
          <Chip t={`Lab · ${t.title}`} /><h2 style={{ fontSize: 22 }}>Test it on {p.biz.name}</h2>
          <p className="soft">Build the {t.title.toLowerCase()} with your own details, give it a task and watch it on your phone. Come back here when you&apos;ve seen your results.</p>
          {doneRun ? <><Feedback ok>Simulation done. Your agent scored {p.ran[k].score} of 100.</Feedback><button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={next}>Continue</button></>
            : <><Link className="btn btn-primary" style={{ alignSelf: "flex-start" }} href={`/build/${k}`}>Open the {t.title.toLowerCase()}</Link><button className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => router.refresh()}>I&apos;ve run it, check again</button></>}
        </>
      );
    } else if (l.lab === "week" && C) {
      body = (
        <>
          <Chip t="Lab · Your week with AI" /><h2 style={{ fontSize: 22 }}>Your AI routine at work</h2>
          <p className="soft">One agent for each part of your week. Practise any of them again before you use it on real work.</p>
          <div className="stack" style={{ gap: 8 }}>{C.opps.slice(0, 5).map((o) => { const A = CAREER_AGENTS[o.id as CareerAgentId]; return A ? <div key={o.id} className="task"><p><strong>{A.name}</strong> · {A.title}</p><Link className="chip line" href={`/career/practice/${o.id}`}>Practise</Link></div> : null; })}</div>
          <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={next}>Save my weekly routine</button>
        </>
      );
    } else if (l.lab === "week") {
      const kinds = Object.keys(p.ran);
      body = (
        <>
          <Chip t="Lab · Your week with AI" /><h2 style={{ fontSize: 22 }}>Your AI routine for the week</h2>
          <div className="stack" style={{ gap: 8 }}>{["wa", "sb", "cs", "ops"].map((k) => <div key={k} className="task"><p><strong>{p.agentTitles[k].short}</strong> · {p.agentTitles[k].title}</p><span className={`chip ${p.ran[k] ? "mint" : "line"}`}>{p.ran[k] ? `Scored ${p.ran[k].score} of 100` : "Not run yet"}</span></div>)}</div>
          <p className="soft small">Scores come from your practice runs.</p>
          {kinds.length ? <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={next}>Save my weekly routine</button> : <><p className="soft">Run at least one simulator first.</p><Link className="btn btn-secondary" href="/sims" style={{ alignSelf: "flex-start" }}>Open my simulators</Link></>}
        </>
      );
    } else body = <><Chip t="Lab" /><button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={next}>Continue</button></>;
  } else {
    const idx = p.timeAnswers.length ? p.timeAnswers[l.order % p.timeAnswers.length] : l.order % SIMTASK.length;
    const T = SIMTASK[idx];
    body = (
      <>
        <Chip t="Simulate" /><h2 style={{ fontSize: 22 }}>Try it on your own {C ? "work" : "business"}</h2>
        <p className="soft">Use what you just learned on a real task from your week.</p>
        <div className="task"><p><strong>{idx === 16 && p.timeOther ? p.timeOther : T[0]}</strong></p><span className="chip line">Your task</span></div>
        {simt ? (
          <>
            <div className="grid2" style={{ gap: 10 }}>
              <div className="card stack" style={{ gap: 2, padding: 14 }}><span className="over">Before</span><span className="disp" style={{ fontSize: 26 }}>{T[1][0]}-{T[1][1]} min</span></div>
              <div className="card stack mintc" style={{ gap: 2, padding: 14 }}><span className="over">With AI</span><span className="disp" style={{ fontSize: 26 }}>{T[2][0]}-{T[2][1]} min</span></div>
            </div>
            <p className="soft small">Estimate from the simulation. Your real time depends on your task.</p>
            <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={async () => { const r = await finishLessonAction(l.id, T[1][0] - T[2][1]); if ("ok" in r) setDone({ next: r.next ?? null }); }}>Finish lesson</button>
          </>
        ) : <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={() => setSimt(true)}>Run it in the simulator</button>}
      </>
    );
  }

  return (
    <>
      <h1 style={{ fontSize: 28 }}>{l.title}</h1>
      {(l.habit || l.outcome) && (
        <div className="row nowrap" style={{ alignItems: "flex-start", gap: 10 }}>
          {l.habit && <span className={`chip ${{ Choose: "sun", Tell: "lilac", Check: "mint", Care: "coral" }[l.habit] ?? "line"}`}>{l.habit}</span>}
          {l.outcome && <p className="soft" style={{ margin: 0 }}><strong style={{ color: "var(--fg)" }}>You will be able to:</strong> {l.outcome}</p>}
        </div>
      )}
      <div className="steps" aria-label="Lesson steps">{(isMission ? STEPM : STEPN).map((s, j) => <span key={s} className={j < step ? "done" : j === step ? "now" : ""}>{j < step ? "Done" : s}</span>)}</div>
      <div className="card stack" style={{ gap: 14 }}>{body}</div>
      {done && (done.level ? (
        <Celebration tier="big" title={`Level ${l.levelN} complete`} sub="You passed every mission and the challenge. Your certificate is ready" xp={done.xp ?? undefined}
          actions={<><Link className="btn btn-primary btn-block" href={`/cert/${l.level}`}>See my certificate</Link><Link className="btn btn-ghost btn-block" href="/roadmap">Back to my roadmap</Link></>} />
      ) : (
        <Celebration tier="medium" title="Lesson complete" sub={l.outcome ? `You can now ${l.outcome.charAt(0).toLowerCase()}${l.outcome.slice(1).replace(/\.$/, "")}` : "Nice work"} stars={done.stars} xp={done.xp ?? undefined}
          actions={<>
            {done.next ? <Link className="btn btn-primary btn-block" href={`/lesson/${done.next}`}>Next lesson</Link> : <Link className="btn btn-primary btn-block" href={`/challenge/${l.level}`}>Take the Level {l.levelN} challenge</Link>}
            <Link className="btn btn-ghost btn-block" href={`/level/${l.level}`}>Back to Level {l.levelN}</Link>
          </>} />
      ))}
    </>
  );
}
