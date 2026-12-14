"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { completeSignupAction, testLoginAction } from "../actions/auth";
import { setTrackAction } from "../actions/funnel";
import { EmailCode, GoogleButton, OrLine } from "../components/auth";
import { authError, callbackUrl, supabase, supabaseReady } from "../lib/supabase-browser";
import { PasswordInput } from "../components/password-input";

/**
 * Step 2 of the funnel: create the account that saves the Check-up. Nothing about the business here: the map is
 * built from the Check-up answers, and the business name comes in the next step (/welcome/details).
 */
export default function Signup() {
  const { s } = useFunnel();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [codeStep, setCodeStep] = useState(false);
  const [err, setErr] = useState<{ field?: "email" | "password"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null), pwRef = useRef<HTMLInputElement>(null);
  const career = s.track === "career" && s.career.role != null;
  const didCheckup = s.answers.type != null || career;

  /** Signed in: save the Check-up to the new account, then ask for the business name. */
  const finish = async (method: string) => {
    const r = await completeSignupAction({ goal: s.goal, answers: { type: s.answers.type ?? null, size: s.answers.size ?? null, channels: s.answers.channels } });
    if ("error" in r) { setBusy(false); return setErr({ text: r.error }); }
    track("signup_completed", { method });
    if (career && !r.needsDetails) await setTrackAction("career");
    router.push(r.needsDetails ? "/welcome/details" : career ? "/career/map" : didCheckup ? "/checkup/building" : "/home");
  };

  /** Point at the field that needs fixing: red outline, message under it, and the keyboard opens there. */
  const fail = (field: "email" | "password", text: string) => { setErr({ field, text }); (field === "email" ? emailRef : pwRef).current?.focus(); };

  const start = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return fail("email", "Enter your email address, like grace@gmail.com.");
    if (supabaseReady && password.length < 8) return fail("password", "Choose a password with at least 8 characters.");
    setBusy(true); setErr(null);
    track("signup_started", {});
    if (!supabaseReady) {
      const t = await testLoginAction(email);
      if ("error" in t) { setBusy(false); return setErr({ text: t.error }); }
      return finish("test");
    }
    const { data, error } = await supabase().auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: callbackUrl("/signup/finish") } });
    if (error) { setBusy(false); return setErr({ text: authError(error.message) }); }
    if (data.session) return finish("email");
    // Supabase hides whether an email is taken: a user with no identities means it already has an account.
    if (data.user && !data.user.identities?.length) { setBusy(false); return fail("email", "This email already has an account. Tap \"I already have an account\" below."); }
    setBusy(false); setCodeStep(true);
  };

  const fieldErr = (f: "email" | "password") => (err?.field === f ? <span className="small" role="alert" style={{ color: "var(--error)", fontWeight: 600 }}>{err.text}</span> : null);
  const red = (f: "email" | "password") => (err?.field === f ? { borderColor: "var(--error)" } : undefined);
  const loginHref = career ? "/login?next=%2Fcareer%2Fmap" : didCheckup ? "/login?next=%2Fcheckup%2Fbuilding" : "/login";

  return (
    <div className="ob">
      <div className="row between"><Logo />{didCheckup && <span className="chip mint"><Icon name="check" /> Check-up done</span>}</div>
      <Foh mood="cheering" size={80} />
      <h1 style={{ fontSize: 30 }}>{career ? "Create your free account to see your Career Map" : didCheckup ? "Create your free account to see your Business Map" : "Create your free account"}</h1>
      <p className="soft">{didCheckup ? "Your answers are saved to your account, so you can come back to your map, your opportunities and your results anytime." : "So you can come back to your progress anytime."}</p>
      {codeStep ? (
        <EmailCode email={email.trim()} onVerified={() => finish("email")} onBack={() => { setCodeStep(false); setErr(null); }} />
      ) : (
        <>
          <div className="stack" style={{ gap: 12 }}>
            {supabaseReady && (
              <>
                <GoogleButton next="/signup/finish" onError={(m) => setErr(m ? { text: m } : null)} />
                <OrLine />
              </>
            )}
            <label className="fl">Email
              <input ref={emailRef} className="inp" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); if (err?.field === "email") setErr(null); }} placeholder="you@example.com" aria-invalid={err?.field === "email"} style={red("email")} />
              {fieldErr("email")}
            </label>
            {supabaseReady
              ? <label className="fl">Password
                  <PasswordInput ref={pwRef} className="inp" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); if (err?.field === "password") setErr(null); }} placeholder="At least 8 characters" aria-invalid={err?.field === "password"} style={red("password")} onKeyDown={(e) => { if (e.key === "Enter") void start(); }} />
                  {fieldErr("password")}
                </label>
              : <p className="soft small">Development: Supabase is not set up, so this is a test sign-up with no password.</p>}
          </div>
          <p className="soft small">By continuing you agree to our <Link href="/terms">terms</Link> and to Mafoh processing your answers to run the service, under the Nigeria Data Protection Act and the data laws of your country. Your answers are encrypted and never used to train AI. You can delete your data in one tap. <Link href="/privacy">Privacy policy</Link>.</p>
          {err && !err.field && <div className="err" role="alert">{err.text}</div>}
          <button className="btn btn-primary btn-block" disabled={busy} onClick={start}>{busy ? "Creating your account..." : "Create my account"}</button>
          <Link className="btn btn-ghost btn-block" href={loginHref}>I already have an account</Link>
        </>
      )}
    </div>
  );
}
