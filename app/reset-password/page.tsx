"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { afterSignInAction } from "../actions/auth";
import { authError, supabase, supabaseReady } from "../lib/supabase-browser";
import { PasswordInput } from "../components/password-input";

/** Opened from the password reset email (through /auth/callback, which signs the person in). */
export default function ResetPassword() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (pw.length < 8) return setErr("Choose a password with at least 8 characters.");
    if (pw !== pw2) return setErr("The two passwords do not match.");
    if (!supabaseReady) return setErr("Password reset needs Supabase, which is not set up here.");
    setBusy(true); setErr("");
    const { error } = await supabase().auth.updateUser({ password: pw });
    if (error) { setBusy(false); return setErr(error.message.toLowerCase().includes("session") ? "This reset link has expired. Ask for a new one." : authError(error.message)); }
    const r = await afterSignInAction();
    router.push("error" in r ? "/login" : r.next);
  };
  return (
    <div className="ob">
      <div className="row between"><Logo /></div>
      <div className="spacer" />
      <Foh mood="calm" size={88} />
      <h1 style={{ fontSize: 30 }}>Choose a new password</h1>
      <label className="fl">New password<PasswordInput className="inp" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 8 characters" /></label>
      <label className="fl">Type it again<PasswordInput className="inp" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
      <div className="err" role="alert">{err}</div>
      <button className="btn btn-primary btn-block" disabled={busy} onClick={save}>Save my new password</button>
      <div className="spacer" />
      <Link className="btn btn-ghost btn-block" href="/forgot-password">Send a new link</Link>
    </div>
  );
}
