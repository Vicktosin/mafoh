"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { completeSignupAction } from "../../actions/auth";
import { setTrackAction } from "../../actions/funnel";

/** After Google sign-in or the email confirmation link: save the account and Check-up, then continue. */
export default function SignupFinish() {
  const { s, ready } = useFunnel();
  const router = useRouter();
  const [err, setErr] = useState("");
  const started = useRef(false);

  const run = useCallback(async () => {
    setErr("");
    const r = await completeSignupAction({ goal: s.goal, answers: { type: s.answers.type ?? null, size: s.answers.size ?? null, channels: s.answers.channels } });
    if ("error" in r) return setErr(r.error);
    if (r.created) track("signup_completed", { method: "google_or_link" });
    const n = new URLSearchParams(location.search).get("next");
    const next = n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/signup") ? n : null;
    const career = s.track === "career" && s.career.role != null;
    if (career && !r.needsDetails) await setTrackAction("career");
    const after = next ?? (career ? "/career/map" : s.answers.type != null ? "/checkup/building" : "/home");
    // New account: name the business first (then the twin intro and the map).
    router.replace(r.needsDetails ? (next ? `/welcome/details?next=${encodeURIComponent(next)}` : "/welcome/details") : after);
  }, [s, router]);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    void run();
  }, [ready, run]);

  return (
    <div className="ob">
      <div className="row between"><Logo /></div>
      <div className="spacer" />
      <Foh mood={err ? "reassuring" : "cheering"} size={88} />
      <h1 style={{ fontSize: 28 }}>{err ? "We could not finish signing you in" : "Signing you in..."}</h1>
      <div className="err" role="alert">{err}</div>
      {err && (
        <>
          <button className="btn btn-primary btn-block" onClick={run}>Try again</button>
          <Link className="btn btn-ghost btn-block" href="/login">Back to log in</Link>
        </>
      )}
      <div className="spacer" />
    </div>
  );
}
