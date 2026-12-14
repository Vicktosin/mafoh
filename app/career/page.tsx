"use client";
import { useRouter } from "next/navigation";
import { Check, Foh, Logo } from "@mafoh/ui";
import { ThemeButton } from "@mafoh/ui/prefs";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";

/** Mafoh for careers: the free Career Check-up for people with jobs and people looking for work. */
export default function CareerLanding() {
  const { set } = useFunnel();
  const router = useRouter();
  return (
    <div className="split">
      <div className="ob">
        <div className="row between"><Logo /><ThemeButton /></div>
        <div className="spacer" />
        <span className="chip lilac" style={{ alignSelf: "flex-start" }}>Free AI Career Check-up</span>
        <h1 className="hero" style={{ fontSize: 40 }}>Find out where AI fits in your work.</h1>
        <p className="soft" style={{ fontSize: 17, maxWidth: "46ch" }}>Tell us about your job, or the job you want, in your own words. Get your Career Map, then watch AI agents do your real tasks on a work laptop: email, reports, spreadsheets, meetings and the core work of your job.</p>
        <div className="card stack" style={{ gap: 10 }}>
          <span className="row nowrap"><Check /><span>2 short pages. Type, or just talk</span></span>
          <span className="row nowrap"><Check /><span>For office jobs and for job seekers</span></span>
          <span className="row nowrap"><Check /><span>Free. Your answers stay private</span></span>
        </div>
        <div className="spacer" />
        <button className="btn btn-primary btn-block" onClick={() => { set({ track: "career", careerStep: 0 }); track("checkup_started", {}); router.push("/career/checkup"); }}>Start my Career Check-up</button>
        <p className="soft small" style={{ textAlign: "center" }}>Mafoh: don&apos;t be afraid. AI is coming, but we&apos;ve got you.</p>
      </div>
      <div className="split-visual" aria-hidden="true">
        <Foh mood="thinking" size={150} />
        <div className="card stack" style={{ width: 300, gap: 10 }}>
          <span className="over coral">Example Career Map</span>
          {([["Email and messages", "High priority", "mint", 58], ["Core sales work", "High priority", "mint", 44], ["Spreadsheets and data", "Medium priority", "sun", 28]] as const).map(([n, r, c, w]) => (
            <div className="stack" style={{ gap: 4 }} key={n}>
              <div className="row between nowrap"><strong style={{ fontSize: 14 }}>{n}</strong><span className={`chip ${c}`}>{r}</span></div>
              <div className="track thin"><b style={{ width: `${w}%` }} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
