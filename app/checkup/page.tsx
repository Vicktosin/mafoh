"use client";
import { useRouter } from "next/navigation";
import { Check, Foh, Logo } from "@mafoh/ui";
import { ThemeButton } from "@mafoh/ui/prefs";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";

export default function CheckupLanding() {
  const { set } = useFunnel();
  const router = useRouter();
  return (
    <div className="split">
      <div className="ob">
        <div className="row between"><Logo /><ThemeButton /></div>
        <div className="spacer" />
        <span className="chip lilac" style={{ alignSelf: "flex-start" }}>Free AI Business Check-up</span>
        <h1 className="hero" style={{ fontSize: 40 }}>Find out where AI fits in your business.</h1>
        <p className="soft" style={{ fontSize: 17, maxWidth: "46ch" }}>Tell us about your business in your own words, by typing or with a voice note. Get your Business Map, see where AI can save you time and bring in sales, and try one idea on your own business.</p>
        <div className="card stack" style={{ gap: 10 }}>
          <span className="row nowrap"><Check /><span>2 short pages. Type, or just talk</span></span>
          <span className="row nowrap"><Check /><span>Free. No card needed</span></span>
          <span className="row nowrap"><Check /><span>Your answers stay private</span></span>
        </div>
        <div className="spacer" />
        <button className="btn btn-primary btn-block" onClick={() => { set({ step: 0 }); track("checkup_started", {}); router.push("/checkup/questions"); }}>Start my Check-up</button>
        <p className="soft small" style={{ textAlign: "center" }}>Mafoh: don&apos;t be afraid. AI is coming, but we&apos;ve got you.</p>
      </div>
      <div className="split-visual" aria-hidden="true">
        <Foh mood="thinking" size={150} />
        <div className="card stack" style={{ width: 300, gap: 10 }}>
          <span className="over coral">Example Business Map</span>
          {([["Customers", "High priority", "mint", 62], ["Marketing", "High priority", "mint", 40], ["Sales and prices", "Medium priority", "sun", 30]] as const).map(([n, r, c, w]) => (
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
