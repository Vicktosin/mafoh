"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { GOALS } from "@mafoh/funnel/content";
import { useFunnel } from "@mafoh/funnel/store";
import { waitlistAction } from "../actions/funnel";

export default function GoalPage() {
  const { s, set } = useFunnel();
  const router = useRouter();
  const [err, setErr] = useState("");
  const [waitlist, setWaitlist] = useState(false);
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [joined, setJoined] = useState(false);

  const next = () => {
    if (!s.goal) return setErr("Pick one to continue.");
    if (s.goal === "other" && !s.other.trim()) return setErr("Tell us in a few words, or pick another option.");
    const g = GOALS.find((x) => x.id === s.goal)!;
    if (g.path === "Business") { set({ step: 0, track: "business" }); router.push("/checkup"); return; }
    // Work goals: Mafoh for careers (the Career Check-up).
    set({ track: "career", careerStep: 0 }); router.push("/career");
  };

  if (waitlist) {
    return (
      <div className="ob">
        <div className="row between"><Logo /><button className="btn btn-ghost btn-sm" onClick={() => setWaitlist(false)}>Back</button></div>
        <div className="spacer" />
        <Foh mood={joined ? "cheering" : "reassuring"} size={92} />
        {joined ? (
          <>
            <h1 style={{ fontSize: 30 }}>You&apos;re on the list</h1>
            <p className="soft" style={{ fontSize: 16 }}>We&apos;ll message you as soon as Mafoh for careers opens. Run a business too? The free Check-up is open now.</p>
            <div className="spacer" />
            <button className="btn btn-primary btn-block" onClick={() => router.push("/checkup")}>Take the free Business Check-up</button>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: 30 }}>Mafoh for careers is coming soon</h1>
            <p className="soft" style={{ fontSize: 16 }}>Join the waitlist and we&apos;ll tell you the day it opens.</p>
            <label className="fl">Phone number or email<input className="inp" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="803 000 0000" autoComplete="tel" /></label>
            <label className="cb"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>Message me when Mafoh for careers opens. I can stop this anytime.</span></label>
            <div className="err" role="alert">{err}</div>
            <div className="spacer" />
            <button className="btn btn-primary btn-block" onClick={async () => {
              const r = await waitlistAction(contact, s.goal, s.goal === "other" ? s.other : null, consent || undefined);
              if ("error" in r) setErr(r.error ?? ""); else setJoined(true);
            }}>Join the waitlist</button>
          </>
        )}
      </div>
    );
  }

  const opt = (g: (typeof GOALS)[number]) => (
    <button key={g.id} className="opt" aria-pressed={s.goal === g.id} onClick={() => { set({ goal: g.id }); setErr(""); }}>
      <span className="dot" />{g.label}
    </button>
  );
  return (
    <div className="ob wide">
      <div className="row between"><Logo /><span className="soft small">Step 1 of 3</span></div>
      <div className="stack" style={{ gap: 6 }}>
        <h1 style={{ fontSize: 30 }}>What would you like to achieve with AI?</h1>
        <p className="soft">Pick the one that matters most right now. You can change it anytime.</p>
      </div>
      <div className="goal-cols stack" style={{ gap: 20 }}>
        <div className="stack" style={{ gap: 10 }}><span className="over">For my business</span>{GOALS.filter((g) => g.group === "biz").map(opt)}</div>
        <div className="stack" style={{ gap: 10 }}>
          <span className="over">For my work</span>{GOALS.filter((g) => g.group === "work").map(opt)}
          {s.goal === "other" && (
            <label className="fl" htmlFor="other">Tell us in your own words
              <textarea id="other" placeholder="I spend all day answering emails" value={s.other} onChange={(e) => set({ other: e.target.value })} />
            </label>
          )}
        </div>
      </div>
      <div className="spacer" />
      <div className="err" role="alert">{err}</div>
      <button className="btn btn-primary btn-block" onClick={next} style={{ maxWidth: 420, alignSelf: "center" }}>Continue</button>
    </div>
  );
}
