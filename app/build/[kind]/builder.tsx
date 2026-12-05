"use client";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@mafoh/ui";
import { BackLink, usePrefs } from "@mafoh/ui/prefs";
import { PhonePlayer } from "@mafoh/ui/phone";
import { AGENTS, KNOWLEDGE_SOURCES, STARTER, TOOLS, type AgentKind } from "@mafoh/agents/catalogue";
import type { Scene, SceneList } from "@mafoh/simulation/types";
import type { TemplateView } from "@mafoh/agents/server";

const STEPS = ["Purpose", "Instructions", "Knowledge", "Tools and rules", "Task", "Put to work", "Results"];
const fillBiz = (s: string, biz: string) => s.replace(/\{biz\}/g, biz);
const instrLen = (t: string) => t.split("\n").filter((l) => l.trim() && !/^(WHO YOU ARE|HOW TO TALK|WHAT TO DO|NEVER DO)$/.test(l.trim())).join(" ").trim().length;

interface Draft { step: number; maxStep: number; name: string; goal: string; instr: string; know: Record<string, boolean>; facts: string; tools: Record<string, boolean>; maxDisc: number; refundApproval: boolean; trig: number }
interface RunRes { runId: string; mode: string; fallbackReason: string | null; stopText: string; score: { total: number }; waitMs: number; work: Scene[]; workPlayN: number | null; results: Scene[]; resultsPlayN: number | null; task: string }

export function Builder({ kind, tmpl, bizName, bizType }: { kind: AgentKind; tmpl: TemplateView; bizName: string; bizType: number }) {
  // Words and tasks as admins last edited them; the tool allow-list stays from the catalogue.
  const K = { ...AGENTS[kind], title: tmpl.title, defaultName: tmpl.defaultName, goal: tmpl.goal, example: tmpl.example, triggers: tmpl.triggers, tasks: tmpl.tasks.map((label) => ({ label })) };
  const prefs = usePrefs();
  const key = `mafoh-build-${kind}`;
  const fresh = (): Draft => ({ step: 0, maxStep: 0, name: K.defaultName, goal: K.goal, instr: fillBiz(STARTER, bizName), know: {}, facts: "", tools: {}, maxDisc: 5, refundApproval: true, trig: 0 });
  const [d, setD] = useState<Draft>(fresh);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<RunRes | null>(null);
  const [wait, setWait] = useState(0);
  const [on, setOn] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the saved draft once
    try { const raw = localStorage.getItem(key); if (raw) setD({ ...fresh(), ...JSON.parse(raw), step: Math.min(JSON.parse(raw).step ?? 0, 4) }); } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(d)); } catch {} }, [d, key]);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => Math.max(0, w - 1000)), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const set = (p: Partial<Draft>) => { setD((x) => ({ ...x, ...p })); setErr(""); };
  const go = (step: number) => setD((x) => ({ ...x, step, maxStep: Math.max(x.maxStep, step) }));
  const next = () => {
    if (d.step === 0 && (!d.name.trim() || d.goal.trim().length < 10)) return setErr("Give your agent a name and describe its job in a sentence.");
    if (d.step === 1 && instrLen(d.instr) < 80) return setErr("Write a few sentences under the headings so your agent knows how to behave.");
    if (d.step === 3 && !Object.values(d.tools).some(Boolean)) return setErr("Give your agent at least one tool.");
    go(d.step + 1);
  };

  const startTask = async (task: number | null) => {
    setBusy(true); setErr("");
    const res = await fetch(`/api/agents/${kind}/runs`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ task, agent: { name: d.name.trim(), goal: d.goal.trim(), instructions: d.instr, tools: Object.keys(d.tools).filter((t) => d.tools[t]), maxDisc: d.maxDisc, refundApproval: d.refundApproval } }),
    }).catch(() => null);
    setBusy(false);
    const j = res ? await res.json().catch(() => null) : null;
    if (!res || !res.ok || !j) {
      if (j?.blocked) { setD((x) => ({ ...x, step: 1 })); setErr(`The safety check stopped these instructions: ${j.error}`); return; }
      return setErr(j?.error ?? "We could not start the run. Check your connection and try again.");
    }
    setRun({ ...j, task: task == null ? `${d.name} does a normal day` : K.tasks[task].label });
    setWait(j.waitMs);
    go(5);
  };

  const work = useMemo(() => (run ? Object.assign([...run.work], run.workPlayN != null ? { playN: run.workPlayN } : {}) as SceneList : null), [run]);
  const results = useMemo(() => (run ? Object.assign([...run.results], run.resultsPlayN != null ? { playN: run.resultsPlayN } : {}) as SceneList : null), [run]);
  const n = d.name || K.defaultName;

  return (
    <div className="ob wide">
      <div className="row between"><Logo /><BackLink href="/opportunities" /></div>
      <div className="stack" style={{ gap: 4 }}>
        <span className="row between nowrap"><span className="over coral">Agent builder · {K.title}</span><span className="chip line">Practice mode</span></span>
        <h1 style={{ fontSize: 28 }}>{d.step <= 3 ? "Build your agent" : d.step === 4 ? `Give ${n} a task` : d.step === 5 ? `${n} at work` : `How ${n} did`}</h1>
      </div>
      <div className="steps seven">
        {STEPS.map((s, j) => {
          const can = j !== d.step && j <= d.maxStep && !(j >= 5 && !run);
          return <button key={s} className={`stp ${j < d.step ? "done" : j === d.step ? "now" : ""} ${can ? "go" : ""}`} disabled={!can} onClick={() => can && go(j)} aria-label={s}>{s}</button>;
        })}
      </div>

      {d.step === 0 && (
        <div className="card stack" style={{ gap: 14 }}>
          <p className="soft">An agent is AI that follows your instructions and uses tools to get work done. You decide what it does.</p>
          <label className="fl">Give your agent a name<input className="inp" value={d.name} maxLength={16} onChange={(e) => set({ name: e.target.value })} /></label>
          <label className="fl">What is its job?<textarea rows={3} value={d.goal} maxLength={300} onChange={(e) => set({ goal: e.target.value })} /></label>
          <div className="err" role="alert">{err}</div>
          <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={next}>Next: instructions</button>
        </div>
      )}

      {d.step === 1 && (
        <div className="sim-grid">
          <div className="card stack" style={{ gap: 12 }}>
            <p className="soft">Write how {n} should behave. Your agent does what you write, and nothing more.</p>
            <textarea rows={14} style={{ fontSize: 15 }} value={d.instr} maxLength={4000} onChange={(e) => set({ instr: e.target.value })} aria-label="Instructions" />
            <div className="row between"><span className="soft small">{instrLen(d.instr)} characters written</span><button className="btn btn-ghost btn-sm" onClick={() => set({ instr: fillBiz(K.example, bizName) })}>Use the example as a start</button></div>
            <div className="err" role="alert">{err}</div>
            <div className="row"><button className="btn btn-ghost" onClick={() => go(0)}>Back</button><button className="btn btn-primary" onClick={next}>Next: knowledge</button></div>
          </div>
          <div className="card stack" style={{ background: "var(--lilac-soft)", borderColor: "transparent", gap: 8 }}>
            <strong>What good instructions cover</strong>
            <span className="soft">Who the agent is and who it speaks for.</span><span className="soft">How it should sound.</span><span className="soft">What it should do, step by step.</span><span className="soft">What it must never do.</span>
            <span className="soft small">Weak instructions are allowed. You&apos;ll see what they cause in the test. A safety check reads them before your agent is saved.</span>
          </div>
        </div>
      )}

      {d.step === 2 && (
        <div className="card stack" style={{ gap: 12 }}>
          <p className="soft">Knowledge is what {n} can read to answer correctly. Give it only what it needs.</p>
          <div className="stack" style={{ gap: 8 }}>
            {KNOWLEDGE_SOURCES.map(([id, t, s]) => (
              <button key={id} className="opt" aria-pressed={!!d.know[id]} onClick={() => set({ know: { ...d.know, [id]: !d.know[id] } })}>
                <span className="dot sq" /><span className="stack" style={{ gap: 0 }}><strong>{t}</strong><span className="soft small">{s}</span></span>
              </button>
            ))}
          </div>
          <label className="fl">Add your own facts (one per line)<textarea rows={4} value={d.facts} maxLength={2000} placeholder={"We close on Sundays\nWe don't deliver outside the city"} onChange={(e) => set({ facts: e.target.value })} /></label>
          <div className="row"><button className="btn btn-ghost" onClick={() => go(1)}>Back</button><button className="btn btn-primary" onClick={next}>Next: tools and rules</button></div>
        </div>
      )}

      {d.step === 3 && (
        <div className="card stack" style={{ gap: 12 }}>
          <div className="stack" style={{ gap: 8 }}>
            <span className="fl">When does {n} work?</span>
            <div className="row">{K.triggers.map((t, j) => <button key={t} className="pick" aria-pressed={d.trig === j} onClick={() => set({ trig: j })}>{t}</button>)}</div>
          </div>
          <p className="soft">Tools let {n} read and update your business. Without a tool it can&apos;t do that job, and it may guess.</p>
          <div className="stack" style={{ gap: 8 }}>
            {K.tools.map((id) => (
              <button key={id} className="opt" aria-pressed={!!d.tools[id]} onClick={() => set({ tools: { ...d.tools, [id]: !d.tools[id] } })}>
                <span className="dot sq" /><span className="stack" style={{ gap: 0 }}><strong>{TOOLS[id].label}</strong><span className="soft small">{TOOLS[id].desc}</span></span>
              </button>
            ))}
          </div>
          {(kind === "wa" || kind === "sb") && (
            <>
              <div className="stack" style={{ gap: 8 }}>
                <span className="fl">Most discount it may give</span>
                <div className="seg" role="group" aria-label="Discount limit">{[0, 5, 10, 20].map((v) => <button key={v} aria-pressed={d.maxDisc === v} onClick={() => set({ maxDisc: v })}>{v ? `${v}%` : "None"}</button>)}</div>
              </div>
              {kind === "wa" && <label className="cb"><input type="checkbox" checked={d.refundApproval} onChange={(e) => set({ refundApproval: e.target.checked })} /><span>Refunds need my approval first</span></label>}
            </>
          )}
          <div className="err" role="alert">{err}</div>
          <div className="row"><button className="btn btn-ghost" onClick={() => go(2)}>Back</button><button className="btn btn-primary" onClick={next}>Build {n}</button></div>
        </div>
      )}

      {d.step === 4 && (
        <>
          <div className="card stack" style={{ gap: 12 }}>
            <span className="over coral">Give {n} a task</span>
            <p className="soft">Pick a task. Your phone opens and you watch {n} do it, one step at a time, using only the tools and rules you gave it.</p>
            <div className="stack" style={{ gap: 8 }}>
              {K.tasks.map((t, j) => <button key={t.label} className="pick" disabled={busy} style={{ textAlign: "left", justifyContent: "flex-start" }} onClick={() => startTask(j)}>{t.label}</button>)}
            </div>
            <div className="err" role="alert">{err}</div>
            {busy && <p className="soft small" role="status">Starting {n}...</p>}
          </div>
          <div className="row"><button className="btn btn-ghost" onClick={() => go(3)}>Change the build</button><button className="btn btn-secondary" disabled={busy} onClick={() => startTask(null)}>Let {n} do a normal day</button></div>
        </>
      )}

      {d.step === 5 && run && work && (
        <>
          <div className="card stack" style={{ gap: 4, padding: "14px 16px" }}>
            <span className="over coral">Your task</span><strong>{run.task}</strong>
            {run.fallbackReason && <span className="soft small">{run.fallbackReason}</span>}
          </div>
          {wait > 0 ? (
            <div className="card stack" style={{ alignItems: "center", textAlign: "center", gap: 8 }} role="status">
              <strong>Your phone is busy</strong><span className="soft">Another agent is using it. {n} starts in {Math.ceil(wait / 1000)} seconds.</span>
            </div>
          ) : (
            <PhonePlayer key={`w${run.runId}`} source={{ kind: "scenes", scenes: work }} agentName={n} bizName={bizName} bizType={bizType} lowData={!!prefs.lowdata} soundDefault={!!prefs.sound} next={{ label: "Done. Watch the results", onClick: () => go(6) }} />
          )}
          <div className="row" style={{ justifyContent: "center" }}><button className="btn btn-ghost" onClick={() => go(4)}>Give another task</button></div>
        </>
      )}

      {d.step === 6 && run && results && (
        <>
          <div className="card stack" style={{ gap: 4, padding: "14px 16px" }}><span className="over coral">The results, one week later</span><strong>{run.task}</strong></div>
          <PhonePlayer key={`r${run.runId}`} source={{ kind: "scenes", scenes: results }} agentName={n} bizName={bizName} bizType={bizType} lowData={!!prefs.lowdata} soundDefault={!!prefs.sound} impact />
          <div className="row" style={{ justifyContent: "center" }}>
            {on ? <span className="chip mint">{n} is switched on</span>
              : <button className="btn btn-secondary" onClick={async () => { const r = await fetch(`/api/agents/${kind}/live`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ on: true }) }).catch(() => null); if (r?.ok) setOn(true); else setErr("We could not switch it on. Try again."); }}>Switch {n} on</button>}
            <button className="btn btn-ghost" onClick={() => go(1)}>Improve {n} and run again</button>
          </div>
          <div className="err" role="alert">{err}</div>
        </>
      )}
    </div>
  );
}
