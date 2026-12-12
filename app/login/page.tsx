"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { afterSignInAction, testLoginAction } from "../actions/auth";
import { EmailCode, GoogleButton, OrLine } from "../components/auth";
import { authError, supabase, supabaseReady } from "../lib/supabase-browser";
import { PasswordInput } from "../components/password-input";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  // Where to go after logging in, for example the map after a Check-up (?next=/checkup/building).
  const [then, setThen] = useState("/home");

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const n = q.get("next");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the address once
    if (n && n.startsWith("/") && !n.startsWith("//")) setThen(n);
    if (q.get("error") === "auth_callback_failed") setErr("That sign-in link did not work or has expired. Try again.");
  }, []);

  const next = async () => {
    const r = await afterSignInAction(then);
    if ("error" in r) { setBusy(false); return setErr(r.error); }
    router.push(r.next);
  };

  const go = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr("Enter your email address.");
    setBusy(true); setErr("");
    if (!supabaseReady) {
      const t = await testLoginAction(email);
      if ("error" in t) { setBusy(false); return setErr(t.error); }
      return next();
    }
    if (!password) { setBusy(false); return setErr("Enter your password."); }
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setBusy(false);
      if (error.message.toLowerCase().includes("not confirmed")) { setConfirm(true); return; }
      return setErr(authError(error.message));
    }
    await next();
  };

  return (
    <div className="ob">
      <div className="row between"><Logo /><BackLink href="/" /></div>
      <div className="spacer" />
      <Foh mood="calm" size={88} />
      <h1 style={{ fontSize: 30 }}>Welcome back</h1>
      {confirm ? (
        <EmailCode email={email.trim()} onVerified={next} onBack={() => setConfirm(false)} />
      ) : (
        <>
          {supabaseReady && (
            <>
              <GoogleButton next={then} onError={setErr} />
              <OrLine />
            </>
          )}
          <label className="fl">Email<input className="inp" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          {supabaseReady
            ? <label className="fl">Password<PasswordInput className="inp" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void go(); }} /></label>
            : <p className="soft small">Development: Supabase is not set up, so this is a test log-in with no password.</p>}
          <div className="err" role="alert">{err}</div>
          <button className="btn btn-primary btn-block" disabled={busy} onClick={go}>Log in</button>
          {supabaseReady && <Link className="btn btn-ghost btn-sm" style={{ alignSelf: "center" }} href="/forgot-password">Forgot your password?</Link>}
        </>
      )}
      <div className="spacer" />
      <p className="soft small" style={{ textAlign: "center" }}>New here? <Link href="/checkup">Take the free Check-up</Link> or <Link href="/signup">create an account</Link> or <Link href="/goal">start for your career</Link>.</p>
    </div>
  );
}
