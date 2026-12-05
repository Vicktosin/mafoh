"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh } from "@mafoh/ui";
import { Confetti } from "@mafoh/ui/confetti";
import { submitChallengeAction } from "../../actions/learn";

interface CQ { id: string; text: string; options: { k: number; o: string }[] }
const NEXT: Record<string, [string, number] | null> = { L1: ["L2", 2], L2: ["BL3", 3], BL3: null };
const PRAISE: Record<string, string> = {
  L1: "Not long ago AI felt like a mystery. Look at you now.",
  L2: "You built agents that stay safe. That is a real skill.",
  BL3: "You tested AI on your own business before touching a thing. That is how it is done.",
};

export function ChallengeView({ code, n, name, cert, questions }: { code: string; n: number; name: string; cert: string; questions: CQ[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState<{ id: string; a: number }[]>([]);
  const [res, setRes] = useState<{ score: number; total: number; pass: boolean } | null>(null);
  const [err, setErr] = useState("");

  if (res) {
    const nx = NEXT[code];
    return (
      <>
        <div className="card stack" style={{ alignItems: "center", textAlign: "center", gap: 12 }}>
          <Foh mood={res.pass ? "proud" : "reassuring"} size={110} />
          <span className="over coral">Level {n} challenge</span>
          <h1 style={{ fontSize: 32 }}>{res.score} of {res.total}</h1>
          <p className="soft">{res.pass ? "You passed. Your certificate is ready." : "So close. You need 4 of 5. Have another look at the lessons and try again after a short break."}</p>
          {!res.pass && <Link className="btn btn-ghost" href={`/level/${code}`}>Back to the lessons</Link>}
        </div>
        {res.pass && (
          <div className="overlay" role="dialog" aria-modal="true" aria-label="Level complete">
            <Confetti />
            <div className="modal">
              <Foh mood="proud" size={120} />
              <span className="over coral">Level {n} complete</span>
              <h1 style={{ fontSize: 40 }}>{name}</h1>
              <div className="result"><div style={{ fontSize: 13, fontWeight: 600 }}>Certificate earned</div><div className="disp" style={{ fontSize: 24 }}>{cert}</div></div>
              <p className="soft" style={{ fontSize: 16 }}>{PRAISE[code]}</p>
              <div className="stack" style={{ width: "100%", gap: 6, marginTop: 6 }}>
                <Link className="btn btn-primary btn-block" href={`/cert/${code}`}>See my certificate</Link>
                <Link className="btn btn-secondary btn-block" href={`/share/${code}`}>Share it</Link>
                {nx ? <Link className="btn btn-ghost btn-block" href={`/level/${nx[0]}`}>Want to go further? Level {nx[1]}</Link> : <Link className="btn btn-ghost btn-block" href="/home">Back home</Link>}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  const q = questions[step];
  return (
    <>
      <span className="soft small" style={{ fontWeight: 700 }}>Question {step + 1} of {questions.length}</span>
      <h1 style={{ fontSize: 26 }}>Level {n} challenge</h1>
      <div className="track"><b style={{ width: `${(step / questions.length) * 100}%` }} /></div>
      <div className="card stack" style={{ gap: 14 }}>
        <h2 style={{ fontSize: 22 }}>{q.text}</h2>
        <div className="stack" style={{ gap: 10 }}>
          {q.options.map(({ k, o }) => (
            <button key={k} className="opt" onClick={async () => {
              const next = [...ans, { id: q.id, a: k }];
              setAns(next);
              if (step + 1 < questions.length) { setStep(step + 1); return; }
              const r = await submitChallengeAction(code, next);
              if (!("score" in r)) { setErr("We could not check your answers. Try again."); return; }
              setRes(r);
              router.refresh();
            }}><span className="dot" />{o}</button>
          ))}
        </div>
        <div className="err" role="alert">{err}</div>
      </div>
    </>
  );
}
