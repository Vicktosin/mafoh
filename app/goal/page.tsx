"use client";
/** Step 1 of the career path: what the person wants AI to do for their work. Career only: business owners start at /checkup. */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@mafoh/ui";
import { GOALS } from "@mafoh/funnel/content";
import { useFunnel } from "@mafoh/funnel/store";

const WORK_GOALS = GOALS.filter((g) => g.group === "work");

export default function GoalPage() {
  const { s, set } = useFunnel();
  const router = useRouter();
  const [err, setErr] = useState("");

  const next = () => {
    // A business goal saved from an older visit does not count here.
    if (!WORK_GOALS.some((g) => g.id === s.goal)) return setErr("Pick one to continue.");
    if (s.goal === "other" && !s.other.trim()) return setErr("Tell us in a few words, or pick another option.");
    set({ track: "career", careerStep: 0 });
    router.push("/career");
  };

  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="soft small">Step 1 of 3</span></div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="over coral">Mafoh for careers</span>
        <h1 style={{ fontSize: 30 }}>What would you like AI to do for your work?</h1>
        <p className="soft">Pick the one that matters most right now. You can change it anytime.</p>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        {WORK_GOALS.map((g) => (
          <button key={g.id} className="opt" aria-pressed={s.goal === g.id} onClick={() => { set({ goal: g.id }); setErr(""); }}>
            <span className="dot" />{g.label}
          </button>
        ))}
        {s.goal === "other" && (
          <label className="fl" htmlFor="other">Tell us in your own words
            <textarea id="other" placeholder="I spend all day answering emails" value={s.other} onChange={(e) => set({ other: e.target.value })} />
          </label>
        )}
      </div>
      <div className="spacer" />
      <div className="err" role="alert">{err}</div>
      <button className="btn btn-primary btn-block" onClick={next}>Continue</button>
    </div>
  );
}
