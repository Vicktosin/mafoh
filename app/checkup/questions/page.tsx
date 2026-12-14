"use client";
/**
 * The Business Check-up: two open pages instead of a long form. Owners tell us about their business, their ideal
 * customers and their problems in their own words, by typing or with a voice note (turned into text, the audio is never
 * kept). Mafoh reads the words (keyword rules, plus an AI model when one is set up in admin) to build the Business Map.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { saveCheckupAction } from "../../actions/funnel";
import { understandBusinessAction } from "../../actions/understand";
import { whoAmI } from "../../actions/auth";
import { TellBox } from "../../components/tell-box";

const AI_OPTS = ["Never", "Sometimes", "Every day"];
const N = 2;
type Field = "about" | "ideal" | "problem" | "ai";

export default function CheckupQuestions() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  const [err, setErr] = useState<Partial<Record<Field, string>>>({});
  const [busy, setBusy] = useState(false);
  const step = Math.min(s.step, N - 1);
  const a = s.answers;

  if (!ready) return <div className="ob"><div className="skel" style={{ height: 300, marginTop: 60 }} /></div>;

  const text = (k: "about" | "ideal" | "problem") => (v: string | ((cur: string) => string)) => {
    set((cur) => ({ answers: { ...cur.answers, [k]: typeof v === "function" ? v(cur.answers[k] ?? "") : v } }));
    setErr((e) => ({ ...e, [k]: undefined }));
  };
  const short = (v?: string) => (v ?? "").trim().length < 8;

  const next = () => {
    const e: typeof err = {};
    if (short(a.about)) e.about = "Tell us a little more about what you sell, by typing or with a voice note.";
    if (short(a.ideal)) e.ideal = "Who buys from you most? A few words are enough.";
    if (Object.keys(e).length) return setErr(e);
    track("checkup_question_answered", { id: "about" });
    set({ step: 1 });
    window.scrollTo({ top: 0 });
  };

  const finish = async () => {
    const e: typeof err = {};
    if (short(a.problem)) e.problem = "Tell us what is hard right now. Type it, or record a voice note.";
    if (a.ai == null) e.ai = "Pick one.";
    if (Object.keys(e).length) return setErr(e);
    setBusy(true);
    track("checkup_question_answered", { id: "problem" });
    // Read the words into the structured answers the map uses. Falls back to keyword rules if no AI key answers.
    const r = await understandBusinessAction({ about: a.about, ideal: a.ideal, problem: a.problem, ai: a.ai }).catch(() => null);
    const answers = r?.answers ?? { ...a, type: a.type ?? 7 };
    set({ answers });
    let utm: Record<string, string> | undefined;
    try { utm = JSON.parse(sessionStorage.getItem("mafoh-utm") || "null") ?? undefined; } catch {}
    const saved = await saveCheckupAction(answers, utm).catch(() => null);
    if (saved && "id" in saved) set({ checkupId: saved.id });
    track("checkup_completed", {});
    const me = await whoAmI();
    router.push(me ? "/checkup/building" : "/signup");
  };

  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="soft small">Page {step + 1} of {N}</span></div>
      <div className="track" role="progressbar" aria-label="Check-up progress" aria-valuenow={step * 50} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${step ? 60 : 15}%` }} /></div>
      <div className="feedback" style={{ alignItems: "flex-start" }}>
        <Foh mood="calm" size={44} />
        <span>{step === 0 ? "Tell us in your own words. Type, or tap the microphone and talk, in English or Pidgin. The more you say, the more accurate your Business Map." : "Last page. Be honest: this is what your Business Map is built on. Nobody else sees it."}</span>
      </div>
      {step === 0 ? (
        <div className="stack" style={{ gap: 22 }}>
          <TellBox id="about" q="What kind of business do you run?" sub="What you sell, where you are, and how you work."
            ph="I run a small pharmacy in Yaba, Lagos. We sell medicines and health products, and customers order on WhatsApp and Instagram. It's me and 2 staff."
            value={a.about ?? ""} onChange={text("about")} err={err.about} />
          <TellBox id="ideal" q="Describe your ideal customers." sub="Who buys from you most, or who you want more of."
            ph="Mothers and older people near the shop who want their medicines delivered fast and at a fair price."
            value={a.ideal ?? ""} onChange={text("ideal")} err={err.ideal} />
        </div>
      ) : (
        <div className="stack" style={{ gap: 22 }}>
          <TellBox id="problem" q="What problems do you face in your business?" sub="What takes too much of your time, what stresses you, what isn't working, what you wish was easier."
            ph="Customers message me all day and I can't reply fast enough. I lose track of who owes me, and I never have time to post on Instagram."
            value={a.problem ?? ""} onChange={text("problem")} err={err.problem} />
          <div className="stack" style={{ gap: 8 }}>
            <span style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 21 }}>Do you or your staff use AI tools today?</span>
            <div className="seg" role="group" aria-label="Do you use AI tools today?" style={{ alignSelf: "flex-start" }}>
              {AI_OPTS.map((o, i) => <button key={o} aria-pressed={a.ai === i} onClick={() => { set((c) => ({ answers: { ...c.answers, ai: i } })); setErr((e) => ({ ...e, ai: undefined })); }}>{o}</button>)}
            </div>
            {err.ai && <span className="small" role="alert" style={{ color: "var(--error)", fontWeight: 600 }}>{err.ai}</span>}
          </div>
        </div>
      )}
      <div className="spacer" />
      <div className="row nowrap">
        {step > 0
          ? <button className="btn btn-ghost" onClick={() => { set({ step: 0 }); setErr({}); }}><Icon name="back" size={18} /> Back</button>
          : <Link className="btn btn-ghost" href="/checkup"><Icon name="back" size={18} /> Back</Link>}
        {step === 0
          ? <button className="btn btn-primary" style={{ flex: 1 }} onClick={next}>Continue</button>
          : <button className="btn btn-primary" style={{ flex: 1 }} disabled={busy} onClick={finish}>{busy ? "Reading your answers..." : "Build my Business Map"}</button>}
      </div>
    </div>
  );
}
