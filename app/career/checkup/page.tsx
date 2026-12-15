"use client";
/**
 * The Career Check-up: three open pages. People tell us about their job (or the job they want), their industry and what
 * their company does, their typical workday, and the problems they face at work, by typing or with a voice note (turned
 * into text; the audio is never kept). A marketer in a bank does not have the same day as one in real estate, so the
 * industry and the workday shape the Career Map and the work simulator. Mafoh reads the words with keyword rules, plus an
 * AI model from the admin key pool when one is set up.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { INDUSTRIES } from "@mafoh/career/industries";
import { understandCareerAction } from "../../actions/understand";
import { saveCareerAction } from "../../actions/funnel";
import { whoAmI } from "../../actions/auth";
import { TellBox } from "../../components/tell-box";

const AI_OPTS = ["Never", "Sometimes", "Every day"];
const OTHER = INDUSTRIES.length;
type TextField = "about" | "companyDo" | "workday" | "problem";
type Field = TextField | "industry" | "ai";
const PAGES = 3;
const TIPS = [
  "Tell us in your own words. Type, or tap the microphone and talk. The more you say, the more accurate your Career Map.",
  "Walk us through a normal day, from the moment you start to when you log off. This is how we find where your time goes.",
  "Last page. Be honest about what slows you down: that is where AI helps most. Nobody else sees it.",
];

export default function CareerCheckup() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  const [err, setErr] = useState<Partial<Record<Field, string>>>({});
  const [busy, setBusy] = useState(false);
  const step = Math.min(s.careerStep, PAGES - 1);
  const a = s.career;

  if (!ready) return <div className="ob"><div className="skel" style={{ height: 300, marginTop: 60 }} /></div>;

  const text = (k: TextField) => (v: string | ((cur: string) => string)) => {
    set((cur) => ({ career: { ...cur.career, [k]: typeof v === "function" ? v(cur.career[k] ?? "") : v } }));
    setErr((e) => ({ ...e, [k]: undefined }));
  };
  const short = (v?: string) => (v ?? "").trim().length < 8;
  const go = (n: number) => { set({ careerStep: n, track: "career" }); setErr({}); window.scrollTo({ top: 0 }); };

  const next = () => {
    const e: typeof err = {};
    if (step === 0) {
      if (short(a.about)) e.about = "Tell us a little more about your work, by typing or with a voice note.";
      if (a.industry == null) e.industry = "Pick the industry closest to yours.";
      else if (a.industry === OTHER && !(a.industryOther ?? "").trim()) e.industry = "Tell us your industry in a few words.";
      if (short(a.companyDo)) e.companyDo = "Tell us what the company does, in a sentence or two.";
    }
    if (step === 1 && short(a.workday)) e.workday = "Walk us through a normal day, even roughly. Type it, or record a voice note.";
    if (Object.keys(e).length) return setErr(e);
    track("checkup_question_answered", { id: step === 0 ? "career_about" : "career_workday" });
    go(step + 1);
  };

  const finish = async () => {
    const e: typeof err = {};
    if (short(a.problem)) e.problem = "Tell us what is hard at work right now. Type it, or record a voice note.";
    if (a.ai == null) e.ai = "Pick one.";
    if (Object.keys(e).length) return setErr(e);
    setBusy(true);
    track("checkup_question_answered", { id: "career_problem" });
    const r = await understandCareerAction({
      about: a.about, problem: a.problem, ai: a.ai, workday: a.workday, companyDo: a.companyDo,
      industry: a.industry, industryOther: a.industry === OTHER ? a.industryOther : undefined,
    }).catch(() => null);
    const career = r?.answers ?? a;
    set({ career, track: "career", careerPick: null });
    await saveCareerAction(career, s.company || undefined).catch(() => null);
    track("checkup_completed", {});
    const me = await whoAmI();
    router.push(me ? "/career/map" : "/signup");
  };

  const pick = (i: number) => { set((c) => ({ career: { ...c.career, industry: i } })); setErr((x) => ({ ...x, industry: undefined })); };
  const alert = (t?: string) => (t ? <span className="small" role="alert" style={{ color: "var(--error)", fontWeight: 600 }}>{t}</span> : null);
  const label = { fontFamily: "var(--display)", fontWeight: 800, fontSize: 21, lineHeight: 1.2, letterSpacing: "-.02em" } as const;

  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="soft small">Page {step + 1} of {PAGES}</span></div>
      <div className="track" role="progressbar" aria-label="Career Check-up progress" aria-valuenow={Math.round(((step + 1) / PAGES) * 100)} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${[15, 50, 80][step]}%` }} /></div>
      <div className="feedback" style={{ alignItems: "flex-start" }}>
        <Foh mood="calm" size={44} />
        <span>{TIPS[step]}</span>
      </div>

      {step === 0 && (
        <div className="stack" style={{ gap: 22 }}>
          <TellBox id="about" q="Tell us about your current job or work." sub="Your job title and what you do. Looking for work? Tell us the job you want."
            ph="I'm a marketing officer. I run our social media pages and email campaigns, and I report on leads every week."
            value={a.about ?? ""} onChange={text("about")} err={err.about} />
          <div className="stack" style={{ gap: 8 }} role="group" aria-labelledby="ind-q">
            <span id="ind-q" style={label}>Which industry is your company in?</span>
            <span className="soft">A marketer in a bank and one in real estate have very different days. Looking for work? Pick the industry you want.</span>
            <div className="row" style={{ gap: 8 }}>
              {INDUSTRIES.map((x, i) => <button key={x.id} type="button" className="pick" aria-pressed={a.industry === i} onClick={() => pick(i)}>{x.label}</button>)}
              <button type="button" className="pick" aria-pressed={a.industry === OTHER} onClick={() => pick(OTHER)}>Something else</button>
            </div>
            {a.industry === OTHER && (
              <input className="inp" value={a.industryOther ?? ""} maxLength={80} placeholder="For example: agriculture, law, fashion"
                onChange={(e) => { const v = e.target.value; set((c) => ({ career: { ...c.career, industryOther: v } })); setErr((x) => ({ ...x, industry: undefined })); }} aria-label="Your industry" />
            )}
            {alert(err.industry)}
          </div>
          <label className="fl">Company name (optional)
            <input className="inp" value={s.company} maxLength={60} onChange={(e) => set({ company: e.target.value })} placeholder="Company name, or leave empty" />
          </label>
          <TellBox id="companyDo" q="What does your company do?" sub="What it sells or offers, and who its customers are. Looking for work? Describe the kind of company you want to join."
            ph="We are a mortgage bank in Lagos. We give home loans to salary earners and families, mostly through our branches and website."
            value={a.companyDo ?? ""} onChange={text("companyDo")} max={600} err={err.companyDo} />
        </div>
      )}

      {step === 1 && (
        <div className="stack" style={{ gap: 22 }}>
          <TellBox id="workday" q="Describe your typical workday." sub="From when you start to when you log off: what you do first, the tools you use, who you work with, what you hand over and to whom. Looking for work? Tell us how you spend a normal day on your job search."
            ph="I start at 8 by clearing email and WhatsApp. At 10 we have a stand-up. Then I write posts in Canva and schedule them, answer comments, and pull numbers from Meta and Google Analytics into Excel for my manager's report every Friday."
            value={a.workday ?? ""} onChange={text("workday")} err={err.workday} rows={7} />
        </div>
      )}

      {step === 2 && (
        <div className="stack" style={{ gap: 22 }}>
          <TellBox id="problem" q="What problems do you face at work?" sub="What takes so much of your time, what stresses you, which tasks you dread, what you wish was faster."
            ph="Too many emails and complaints, and my Friday report takes hours because I copy numbers from three spreadsheets. I also worry AI will take my job."
            value={a.problem ?? ""} onChange={text("problem")} err={err.problem} />
          <div className="stack" style={{ gap: 8 }}>
            <span style={label}>Do you use AI tools today?</span>
            <div className="seg" role="group" aria-label="Do you use AI tools today?" style={{ alignSelf: "flex-start" }}>
              {AI_OPTS.map((o, i) => <button key={o} aria-pressed={a.ai === i} onClick={() => { set((c) => ({ career: { ...c.career, ai: i } })); setErr((x) => ({ ...x, ai: undefined })); }}>{o}</button>)}
            </div>
            {alert(err.ai)}
          </div>
        </div>
      )}

      <div className="spacer" />
      <div className="row nowrap">
        {step > 0
          ? <button className="btn btn-ghost" onClick={() => go(step - 1)}><Icon name="back" size={18} /> Back</button>
          : <Link className="btn btn-ghost" href="/career"><Icon name="back" size={18} /> Back</Link>}
        {step < PAGES - 1
          ? <button className="btn btn-primary" style={{ flex: 1 }} onClick={next}>Continue</button>
          : <button className="btn btn-primary" style={{ flex: 1 }} disabled={busy} onClick={finish}>{busy ? "Reading your answers..." : "Build my Career Map"}</button>}
      </div>
    </div>
  );
}
