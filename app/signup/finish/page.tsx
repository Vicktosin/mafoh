"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { completeSignupAction } from "../../actions/auth";
import { clearSignupOpts, readSignupOpts } from "../../components/auth";

/** After Google sign-in or the email confirmation link: save the account, business and Check-up, then continue. */
export default function SignupFinish() {
  const { s, ready } = useFunnel();
  const router = useRouter();
  const [err, setErr] = useState("");
  const started = useRef(false);

  const run = useCallback(async () => {
    setErr("");
    const o = readSignupOpts();
    const r = await completeSignupAction({ name: s.ownerName || undefined, bizName: s.bizName || undefined, phone: o.phone || undefined, goal: s.goal, answers: { type: s.answers.type ?? null, size: s.answers.size ?? null, channels: s.answers.channels }, waOptIn: o.wa, smsOptIn: o.sms });
    if ("error" in r) return setErr(r.error);
    clearSignupOpts();
    if (r.created) track("signup_completed", { method: "google_or_link" });
    const next = new URLSearchParams(location.search).get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/signup") ? next : r.created ? "/welcome/twin" : "/home");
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
      <h1 style={{ fontSize: 28 }}>{err ? "We could not finish signing you in" : "Saving your Business Map..."}</h1>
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
