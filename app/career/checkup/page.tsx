"use client";
/**
 * The Career Check-up: two open pages. People tell us about their job (or the job they want) and the problems they face
 * at work, by typing or with a voice note (turned into text; the audio is never kept). Mafoh reads the words to build
 * the Career Map: keyword rules, plus an AI model from the admin key pool when one is set up.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { understandCareerAction } from "../../actions/understand";
import { saveCareerAction } from "../../actions/funnel";
import { whoAmI } from "../../actions/auth";
import { TellBox } from "../../components/tell-box";

const AI_OPTS = ["Never", "Sometimes", "Every day"];
type Field = "about" | "problem" | "ai";

export default function CareerCheckup() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  const [err, setErr] = useState<Partial<Record<Field, string>>>({});
  const [busy, setBusy] = useState(false);
  const step = Math.min(s.careerStep, 1);
  const a = s.career;

  if (!ready) return <div className="ob"><div className="skel" style={{ height: 300, marginTop: 60 }} /></div>;

  const text = (k: "about" | "problem") => (v: string | ((cur: string) => string)) => {
    set((cur) => ({ career: { ...cur.career, [k]: typeof v === "function" ? v(cur.career[k] ?? "") : v } }));
    setErr((e) => ({ ...e, [k]: undefined }));
  };
  const short = (v?: string) => (v ?? "").trim().length < 8;

  const next = () => {
    if (short(a.about)) return setErr({ about: "Tell us a little more about your work, by typing or with a voice note." });
    track("checkup_question_answered", { id: "career_about" });
    set({ careerStep: 1, track: "career" });
    window.scrollTo({ top: 0 });
  };

  const finish = async () => {
    const e: typeof err = {};
    if (short(a.problem)) e.problem = "Tell us what is hard at work right now. Type it, or record a voice note.";
    if (a.ai == null) e.ai = "Pick one.";
    if (Object.keys(e).length) return setErr(e);
    setBusy(true);
    track("checkup_question_answered", { id: "career_problem" });
    const r = await understandCareerAction({ about: a.about, problem: a.problem, ai: a.ai }).catch(() => null);
    const career = r?.answers ?? a;
    set({ career, track: "career", careerPick: null });
    await saveCareerAction(career, s.company || undefined).catch(() => null);
    track("checkup_completed", {});
    const me = await whoAmI();
    router.push(me ? "/career/map" : "/signup");
  };

  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="soft small">Page {step + 1} of 2</span></div>
      <div className="track" role="progressbar" aria-label="Career Check-up progress" aria-valuenow={step * 50} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${step ? 60 : 15}%` }} /></div>
      <div className="feedback" style={{ alignItems: "flex-start" }}>
        <Foh mood="calm" size={44} />
        <span>{step === 0 ? "Tell us in your own words. Type, or tap the microphone and talk. The more you say, the more accurate your Career Map." : "Last page. Be honest about what slows you down: that is where AI helps most. Nobody else sees it."}</span>
      </div>
      {step === 0 ? (
        <div className="stack" style={{ gap: 22 }}>
          <TellBox id="about" q="Tell us about your current job or work." sub="What you do, the kind of company, and what a normal week looks like. Looking for work? Tell us the job you want."
            ph="I'm a customer service officer at a mobile network in Lagos. I answer emails and live chats all day, log complaints and send a weekly report to my manager."
            value={a.about ?? ""} onChange={text("about")} err={err.about} />
          <label className="fl">Where do you work? (optional)
            <input className="inp" value={s.company} maxLength={60} onChange={(e) => set({ company: e.target.value })} placeholder="Company name, or leave empty" />
          </label>
        </div>
      ) : (
        <div className="stack" style={{ gap: 22 }}>
          <TellBox id="problem" q="What problems do you face at work?" sub="What takes so much of your time, what stresses you, which tasks you dread, what you wish was faster."
            ph="Too many emails and complaints, and my Friday report takes hours because I copy numbers from three spreadsheets. I also worry AI will take my job."
            value={a.problem ?? ""} onChange={text("problem")} err={err.problem} />
          <div className="stack" style={{ gap: 8 }}>
            <span style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 21 }}>Do you use AI tools today?</span>
            <div className="seg" role="group" aria-label="Do you use AI tools today?" style={{ alignSelf: "flex-start" }}>
              {AI_OPTS.map((o, i) => <button key={o} aria-pressed={a.ai === i} onClick={() => { set((c) => ({ career: { ...c.career, ai: i } })); setErr((x) => ({ ...x, ai: undefined })); }}>{o}</button>)}
            </div>
            {err.ai && <span className="small" role="alert" style={{ color: "var(--error)", fontWeight: 600 }}>{err.ai}</span>}
          </div>
        </div>
      )}
      <div className="spacer" />
      <div className="row nowrap">
        {step > 0
          ? <button className="btn btn-ghost" onClick={() => { set({ careerStep: 0 }); setErr({}); }}><Icon name="back" size={18} /> Back</button>
          : <Link className="btn btn-ghost" href="/career"><Icon name="back" size={18} /> Back</Link>}
        {step === 0
          ? <button className="btn btn-primary" style={{ flex: 1 }} onClick={next}>Continue</button>
          : <button className="btn btn-primary" style={{ flex: 1 }} disabled={busy} onClick={finish}>{busy ? "Reading your answers..." : "Build my Career Map"}</button>}
      </div>
    </div>
  );
}
