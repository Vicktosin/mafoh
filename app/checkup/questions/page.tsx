"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, Logo } from "@mafoh/ui";
import { CHECKUP_QUESTIONS, TIME_OTHER, TYPE_OTHER, type CheckupAnswers } from "@mafoh/funnel/content";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { saveCheckupAction } from "../../actions/funnel";
import { whoAmI } from "../../actions/auth";

const N = CHECKUP_QUESTIONS.length;

export default function CheckupQuestions() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  const [err, setErr] = useState("");
  const step = Math.min(s.step, N - 1);
  const q = CHECKUP_QUESTIONS[step];
  const a = s.answers;

  if (!ready) return <div className="ob"><div className="skel" style={{ height: 300, marginTop: 60 }} /></div>;

  const persist = (answers: CheckupAnswers) => {
    let utm: Record<string, string> | undefined;
    try { utm = JSON.parse(sessionStorage.getItem("mafoh-utm") || "null") ?? undefined; } catch {}
    saveCheckupAction(answers, utm).then((r) => { if ("id" in r) set({ checkupId: r.id }); });
  };
  const advance = (answers: CheckupAnswers) => {
    track("checkup_question_answered", { id: q.id });
    persist(answers);
    setErr("");
    if (step < N - 1) set({ step: step + 1 });
    else { track("checkup_completed", {}); whoAmI().then((me) => router.push(me ? "/checkup/building" : "/signup")); }
  };
  const setA = (p: Partial<CheckupAnswers>) => set((cur) => ({ answers: { ...cur.answers, ...p } }));

  const multi = q.type === "many";
  const selected = (i: number) => (multi ? ((a[q.id as "time" | "channels"] ?? []) as number[]).includes(i) : a[q.id as keyof CheckupAnswers] === i);

  const pick = (i: number) => {
    if (multi) {
      const key = q.id as "time" | "channels";
      const arr = a[key] ?? [];
      if (arr.includes(i)) setA({ [key]: arr.filter((x) => x !== i) });
      else {
        if (q.max && arr.length >= q.max) return setErr(`Pick up to ${q.max}. Untick one first.`);
        setA({ [key]: [...arr, i] });
      }
      setErr("");
      return;
    }
    const next = { ...a, [q.id]: i };
    setA({ [q.id]: i });
    if (q.id === "type" && i === TYPE_OTHER) return;
    advance(next);
  };

  const onNext = () => {
    if (multi && !((a[q.id as "time" | "channels"] ?? []) as number[]).length) return setErr("Pick at least one to continue.");
    if (q.id === "time" && (a.time ?? []).includes(TIME_OTHER) && !(a.timeOther ?? "").trim()) return setErr("Tell us what else takes your time, in a few words.");
    if (q.id === "type" && a.type === TYPE_OTHER && !(a.typeOther ?? "").trim()) return setErr("Tell us what you sell, in a few words.");
    if (q.type === "text" && (a.problem ?? "").trim().length < 3 && !a.voice) return setErr("Tell us in a few words, or record a voice note.");
    advance(a);
  };

  const showOther = q.id === "type" && a.type === TYPE_OTHER;
  const needNext = q.type !== "one" || showOther;

  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="soft small">Question {step + 1} of {N}</span></div>
      <div className="track" role="progressbar" aria-label="Check-up progress" aria-valuenow={Math.round((step / N) * 100)} aria-valuemin={0} aria-valuemax={100}>
        <b style={{ width: `${Math.round((step / N) * 100)}%` }} />
      </div>
      <div className="stack" style={{ gap: 14, marginTop: 6 }}>
        <h2 style={{ fontSize: 26 }}>{q.q}</h2>
        {q.sub && <p className="soft">{q.sub}</p>}
        {q.type === "text" ? (
          <>
            <textarea aria-label={q.q} placeholder={q.ph} value={a.problem ?? ""} onChange={(e) => setA({ problem: e.target.value })} maxLength={600} />
            <button className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => setA({ voice: true })}>
              <Icon name="mic" /> {a.voice ? "Record again" : "Record a voice note"}
            </button>
            <p className="soft small" role="status">{a.voice ? "Voice note added. Mafoh turns it into text for you." : ""}</p>
          </>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            {q.opts.map((o, i) => (
              <button key={o} className="opt" aria-pressed={selected(i)} onClick={() => pick(i)}>
                <span className={`dot${multi ? " sq" : ""}`} />{o}
              </button>
            ))}
          </div>
        )}
        {showOther && (
          <label className="fl">Tell us what you sell
            <input className="inp" value={a.typeOther ?? ""} onChange={(e) => setA({ typeOther: e.target.value })} placeholder="For example: phone accessories" maxLength={120} />
          </label>
        )}
        {q.id === "time" && (a.time ?? []).includes(TIME_OTHER) && (
          <label className="fl">What else takes your time?
            <input className="inp" value={a.timeOther ?? ""} onChange={(e) => setA({ timeOther: e.target.value })} placeholder="For example: going to the market" maxLength={120} />
          </label>
        )}
      </div>
      <div className="spacer" />
      <div className="err" role="alert">{err}</div>
      <div className="row nowrap">
        {step > 0 ? (
          <button className="btn btn-ghost" onClick={() => { set({ step: step - 1 }); setErr(""); }}><Icon name="back" size={18} /> Back</button>
        ) : (
          <Link className="btn btn-ghost" href="/checkup"><Icon name="back" size={18} /> Back</Link>
        )}
        {needNext && <button className="btn btn-primary" style={{ flex: 1 }} onClick={onNext}>{step === N - 1 ? "See my results" : "Continue"}</button>}
      </div>
    </div>
  );
}
