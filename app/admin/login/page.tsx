"use client";
/**
 * The Mafoh team's own sign-in, separate from the learner login. Only accounts with an admin role get past it,
 * then the 2FA code. Nothing here links to the learner side, and the learner pages do not link here.
 */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@mafoh/ui";
import { adminSignInAction, testLoginAction } from "../../actions/auth";
import { authError, supabase, supabaseReady } from "../../lib/supabase-browser";
import { PasswordInput } from "../../components/password-input";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = "Mafoh admin"; }, []);

  const go = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr("Enter your work email address.");
    setBusy(true); setErr("");
    if (supabaseReady) {
      if (!password) { setBusy(false); return setErr("Enter your password."); }
      const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
      if (error) { setBusy(false); return setErr(authError(error.message)); }
    } else {
      const t = await testLoginAction(email);
      if ("error" in t) { setBusy(false); return setErr(t.error); }
    }
    const r = await adminSignInAction();
    if ("error" in r) {
      // Not on the team: leave no session behind.
      if (supabaseReady) await supabase().auth.signOut().catch(() => {});
      setBusy(false); return setErr(r.error);
    }
    router.replace(r.next);
  };

  return (
    <div className="ob">
      <div className="row between"><Logo href="/admin/login" /><span className="chip line">Admin</span></div>
      <div className="spacer" />
      <h1 style={{ fontSize: 28 }}>Mafoh admin sign-in</h1>
      <p className="soft">For the Mafoh team only. You will be asked for your 6-digit code next.</p>
      <label className="fl">Work email<input className="inp" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      {supabaseReady
        ? <label className="fl">Password<PasswordInput className="inp" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void go(); }} /></label>
        : <p className="soft small">Development: Supabase is not set up, so this is a test sign-in with no password.</p>}
      <div className="err" role="alert">{err}</div>
      <button className="btn btn-primary btn-block" disabled={busy} onClick={go}>Sign in</button>
      <div className="spacer" />
    </div>
  );
}
