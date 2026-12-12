"use client";
import Link from "next/link";
import { useState } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { authError, callbackUrl, supabase, supabaseReady } from "../lib/supabase-browser";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr("Enter your email address.");
    if (!supabaseReady) return setErr("Password reset needs Supabase, which is not set up here.");
    setBusy(true); setErr("");
    const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: callbackUrl("/reset-password") });
    setBusy(false);
    if (error) return setErr(authError(error.message));
    setSent(true);
  };
  return (
    <div className="ob">
      <div className="row between"><Logo /><BackLink href="/login" /></div>
      <div className="spacer" />
      <Foh mood="calm" size={88} />
      <h1 style={{ fontSize: 30 }}>Reset your password</h1>
      {sent ? (
        <p className="soft">If <strong>{email.trim()}</strong> has a Mafoh account, we sent it a link. Open it on this device to choose a new password.</p>
      ) : (
        <>
          <p className="soft">Enter the email you signed up with and we will send you a link.</p>
          <label className="fl">Email<input className="inp" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          <div className="err" role="alert">{err}</div>
          <button className="btn btn-primary btn-block" disabled={busy} onClick={send}>Send me a link</button>
        </>
      )}
      <div className="spacer" />
      <Link className="btn btn-ghost btn-block" href="/login">Back to log in</Link>
    </div>
  );
}
