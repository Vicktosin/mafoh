"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh } from "@mafoh/ui";
import { Celebration } from "@mafoh/ui/celebrate";
import { submitChallengeAction } from "../../actions/learn";

interface CQ { id: string; text: string; options: { k: number; o: string }[] }
const NEXT: Record<string, [string, number] | null> = { L1: ["L2", 2], L2: ["BL3", 3], BL3: null, CL3: null };
const PRAISE: Record<string, string> = {
  L1: "Not long ago AI felt like a mystery. Look at you now.",
  L2: "You built agents that stay safe. That is a real skill.",
  BL3: "You tested AI on your own business before touching a thing. That is how it is done.",
  CL3: "You built agents for your own job and checked them before they touched real work. That is how it is done.",
};

export function ChallengeView({ code, n, cert, questions, career = false }: { career?: boolean; code: string; n: number; name: string; cert: string; questions: CQ[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState<{ id: string; a: number }[]>([]);
  const [res, setRes] = useState<{ score: number; total: number; pass: boolean; need: number; verifyCode: string | null; missionsLeft: string[] } | null>(null);
  const [err, setErr] = useState("");

  if (res) {
    const nx = career && code === "L2" ? (["CL3", 3] as [string, number]) : NEXT[code];
    const certified = res.pass && !!res.verifyCode;
    const left = res.missionsLeft.map((id) => Number(id.split("-")[1])).filter(Boolean);
    const lessons = left.length === 1 ? `lesson ${left[0]}` : `lessons ${left.slice(0, -1).join(", ")} and ${left[left.length - 1]}`;
    return (
      <>
        <div className="card stack" style={{ alignItems: "center", textAlign: "center", gap: 12 }}>
          <Foh mood={res.pass ? "proud" : "reassuring"} size={110} />
          <span className="over coral">Level {n} challenge</span>
          <h1 style={{ fontSize: 32 }}>{res.score} of {res.total}</h1>
          <p className="soft">{certified ? "You passed. Your certificate is ready."
            : res.pass ? `You passed the challenge. Finish the mission in ${lessons} to get your certificate.`
            : `Nice effort. You need ${res.need} of ${res.total}. Have another look at the lessons and try again after a short break.`}</p>
          {!certified && <Link className={`btn ${res.pass ? "btn-primary" : "btn-ghost"}`} href={`/level/${code}`}>{res.pass ? "Go to my missions" : "Back to the lessons"}</Link>}
        </div>
        {certified && (
          <Celebration tier="big" title={`Level ${n} complete`} sub={PRAISE[code]}
            actions={<>
              <div className="result" style={{ width: "100%" }}><div style={{ fontSize: 13, fontWeight: 600 }}>Certificate earned</div><div className="disp" style={{ fontSize: 22 }}>{cert}</div></div>
              <Link className="btn btn-primary btn-block" href={`/cert/${code}`}>See my certificate</Link>
              <Link className="btn btn-secondary btn-block" href={`/share/${code}`}>Share it</Link>
              {nx ? <Link className="btn btn-ghost btn-block" href={`/level/${nx[0]}`}>Want to go further? Level {nx[1]}</Link> : <Link className="btn btn-ghost btn-block" href="/home">Back home</Link>}
            </>} />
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
