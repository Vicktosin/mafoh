"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { naira } from "@mafoh/shared/format";
import { LEVELS, LEVEL_ORDER_BIZ, PLACE, type LevelCode } from "@mafoh/learning/content";
import { chooseLevelAction, placementAction } from "../actions/learn";

type Ans = Record<string, number | number[]>;
const TOTAL = PLACE.length + 1;

export function PlacementView({ aiPrefill }: { aiPrefill: number | null }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState<Ans>(() => { const a: Ans = {}; if (aiPrefill != null) a[0] = aiPrefill; return a; });
  const [rec, setRec] = useState<LevelCode | null>(null);
  const [start, setStart] = useState<LevelCode>("L1");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (step !== TOTAL) return;
    let alive = true;
    (async () => {
      const t0 = Date.now();
      const r = await placementAction(ans);
      await new Promise((res) => setTimeout(res, Math.max(0, 1100 - (Date.now() - t0))));
      if (!alive) return;
      if ("error" in r) { setErr(r.error ?? ""); setStep(TOTAL - 1); return; }
      setRec(r.rec); setStart(r.rec);
    })();
    return () => { alive = false; };
  }, [step, ans]);

  if (rec) {
    return (
      <div className="ob">
        <div className="row between"><Logo /><span className="chip lilac">Your result</span></div>
        <div className="spacer" />
        <h1 style={{ fontSize: 30 }}>We recommend you start at Level {LEVELS[rec].n}: {LEVELS[rec].name}</h1>
        <p className="soft">{rec === "L1" ? "We'll start with the basics and build up quickly." : rec === "L2" ? "You already understand the basics. Next, you'll learn how AI agents work and put them to work for you." : "You're confident with AI and agents. Let's apply it straight to your business."}</p>
        <div className="stack" style={{ gap: 10 }} role="group" aria-label="Choose your starting level">
          {LEVEL_ORDER_BIZ.map((k) => (
            <button key={k} className="opt" aria-pressed={start === k} onClick={() => setStart(k)}>
              <span className="dot" />
              <span className="stack" style={{ gap: 0 }}><strong>Level {LEVELS[k].n}: {LEVELS[k].name}</strong><span className="soft small">{k === rec ? "Recommended for you" : k === "L1" ? "Start from the beginning" : k === "L2" ? "AI that takes action for you" : "Apply AI to your own business"}</span></span>
            </button>
          ))}
        </div>
        {LEVEL_ORDER_BIZ.indexOf(start) > LEVEL_ORDER_BIZ.indexOf(rec) && <p className="soft small">You can always come back to earlier levels if you need to.</p>}
        <div className="spacer" />
        <button className="btn btn-primary btn-block" onClick={async () => { await chooseLevelAction(start); router.push("/home"); }}>Start Level {LEVELS[start].n}</button>
      </div>
    );
  }

  let body: React.ReactNode;
  if (step < PLACE.length) {
    const q = PLACE[step];
    const cur = ans[step];
    const prefilled = step === 0 && aiPrefill != null;
    body = (
      <>
        <span className="over coral">Question {step + 1} of {TOTAL}</span>
        <h2 style={{ fontSize: 25 }}>{q.q}</h2>
        {prefilled && <span className="chip mint" style={{ alignSelf: "flex-start" }}>Filled in from your Check-up</span>}
        <div className="stack" style={{ gap: 10 }}>
          {q.opts.map((o, i) => {
            const on = q.many ? ((cur as number[]) ?? []).includes(i) : cur === i;
            return (
              <button key={o} className="opt" aria-pressed={on} onClick={() => {
                if (q.many) { const a = (cur as number[]) ?? []; setAns({ ...ans, [step]: a.includes(i) ? a.filter((x) => x !== i) : [...a, i] }); }
                else { setAns({ ...ans, [step]: i }); setStep(step + 1); }
              }}>
                <span className={`dot${q.many ? " sq" : ""}`} />{o}
              </button>
            );
          })}
        </div>
        {(q.many || prefilled) && <button className="btn btn-primary btn-block" onClick={() => { if (q.many && !((cur as number[]) ?? []).length) return setErr("Pick at least one."); setErr(""); setStep(step + 1); }}>Continue</button>}
      </>
    );
  } else if (step === PLACE.length) {
    body = (
      <>
        <span className="over coral">Small task · {TOTAL} of {TOTAL}</span>
        <h2 style={{ fontSize: 25 }}>Make this prompt better</h2>
        <p className="soft">Tap the prompt you would send to get a useful answer.</p>
        <div className="stack" style={{ gap: 10 }}>
          <button className="opt" onClick={() => { setAns({ ...ans, task: 0 }); setStep(TOTAL); }}><span className="dot" />&quot;Reply to this customer.&quot;</button>
          <button className="opt" onClick={() => { setAns({ ...ans, task: 1 }); setStep(TOTAL); }}><span className="dot" />&quot;Reply to this customer politely in 2 sentences, confirm the price is {naira(3500)}, and ask if they want delivery.&quot;</button>
        </div>
      </>
    );
  } else {
    body = <div className="stack" style={{ alignItems: "flex-start" }}><Foh mood="thinking" size={88} /><h2 style={{ fontSize: 25 }}>Finding your level</h2></div>;
  }

  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="soft small">{Math.min(step + 1, TOTAL)} of {TOTAL}</span></div>
      <div className="track"><b style={{ width: `${Math.round((Math.min(step, TOTAL) / TOTAL) * 100)}%` }} /></div>
      <div className="stack" style={{ gap: 14, marginTop: 8 }}>{body}</div>
      <div className="err" role="alert">{err}</div>
      <div className="spacer" />
      {step > 0 && step <= PLACE.length && <button className="btn btn-ghost" style={{ alignSelf: "flex-start" }} onClick={() => setStep(step - 1)}><Icon name="back" size={18} /> Back</button>}
    </div>
  );
}
