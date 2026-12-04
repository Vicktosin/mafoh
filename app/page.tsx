import Link from "next/link";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { ThemeButton } from "@mafoh/ui/prefs";
import { RotatingWords, TrackLanding } from "./welcome-client";

export default function Welcome() {
  return (
    <div className="split">
      <TrackLanding />
      <div className="ob">
        <div className="row between">
          <Logo />
          <ThemeButton />
        </div>
        <div className="spacer" />
        <div className="foh-mobile" style={{ alignSelf: "flex-start" }}>
          <Foh mood="calm" size={104} className="foh-bob" />
        </div>
        <h1 className="hero" style={{ fontSize: 44 }}>Don&apos;t be afraid.</h1>
        <RotatingWords />
        <p className="soft" style={{ fontSize: 17, maxWidth: "46ch" }}>
          AI is coming, but we&apos;ve got you. Find where AI fits in your business, try it safely on your own customers, and learn at your own pace.
        </p>
        <div className="spacer" />
        <div className="stack">
          <Link className="btn btn-primary btn-block" href="/checkup">Start my free AI Business Check-up</Link>
          <Link className="btn btn-secondary btn-block" href="/goal">Learn AI for my career</Link>
          <Link className="btn btn-ghost btn-block" href="/login">I already have an account</Link>
        </div>
        <p className="soft small" style={{ textAlign: "center" }}>Works in your browser on any phone or laptop. Install it like an app.</p>
      </div>
      <div className="split-visual" aria-hidden="true">
        <span className="motif" style={{ border: "2px solid var(--sun)", width: 180, height: 64, left: 40, top: 80, opacity: 0.5 }} />
        <span className="motif" style={{ border: "2px solid var(--lilac)", width: 150, height: 64, right: 30, top: 170, opacity: 0.5 }} />
        <span className="motif" style={{ border: "2px solid var(--mint)", width: 170, height: 64, left: 60, bottom: 90, opacity: 0.5 }} />
        <Foh mood="calm" size={200} />
        <div className="result" style={{ width: "auto", textAlign: "center" }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Reply assistant test</div>
          <div className="disp" style={{ fontSize: 32 }}>3 of 5 answered</div>
          <div style={{ fontSize: 13 }}>2 handed to the owner, as planned</div>
        </div>
        <div className="row" style={{ justifyContent: "center" }}>
          <span className="chip sun"><Icon name="flame" /> 5-day streak</span>
          <span className="chip lilac">Tested before going live</span>
        </div>
      </div>
    </div>
  );
}
