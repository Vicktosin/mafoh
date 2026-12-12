"use client";
/** Pieces shared by the sign-up and log-in pages (Supabase Auth). */
import { useState } from "react";
import { authError, callbackUrl, supabase } from "../lib/supabase-browser";

const G = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z" />
  </svg>
);

/** Google sign-in: Supabase sends the person back to /auth/callback, then to `next`. */
export function GoogleButton({ next, before, onError }: { next: string; before?: () => boolean | void; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn btn-secondary btn-block" disabled={busy} onClick={async () => {
      if (before?.() === false) return;
      setBusy(true); onError("");
      const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callbackUrl(next) } });
      if (error) { setBusy(false); onError(authError(error.message)); }
    }}>
      <span className="row nowrap" style={{ gap: 10, justifyContent: "center" }}><G /> Continue with Google</span>
    </button>
  );
}

export const OrLine = () => (
  <div className="row nowrap soft small" style={{ gap: 10, alignItems: "center" }}>
    <span style={{ flex: 1, height: 1, background: "var(--line)" }} />or<span style={{ flex: 1, height: 1, background: "var(--line)" }} />
  </div>
);

/** The 6-digit code Supabase emails to confirm a new account. The link in the same email also works. */
export function EmailCode({ email, onVerified, onBack }: { email: string; onVerified: () => Promise<void> | void; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const verify = async () => {
    if (!/^\d{6}$/.test(code)) return setErr("Enter the 6-digit code.");
    setBusy(true); setErr("");
    const { error } = await supabase().auth.verifyOtp({ email, token: code, type: "signup" });
    if (error) { setBusy(false); return setErr(authError(error.message)); }
    await onVerified();
    setBusy(false);
  };
  const resend = async () => {
    setErr(""); setNote("");
    const { error } = await supabase().auth.resend({ type: "signup", email });
    if (error) setErr(authError(error.message)); else setNote("We sent the email again.");
  };
  return (
    <div className="stack" style={{ gap: 12 }}>
      <p className="soft">We sent an email to <strong>{email}</strong>. Tap the link in it on this device to confirm your email. Can&apos;t find it? Check your spam folder.</p>
      <label className="fl">Or, if the email shows a 6-digit code, enter it here
        <input className="inp" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" autoComplete="one-time-code" />
      </label>
      {note && <span className="small" role="status">{note}</span>}
      <div className="err" role="alert">{err}</div>
      <button className="btn btn-primary btn-block" disabled={busy} onClick={verify}>Confirm my email</button>
      <div className="row between">
        <button className="btn btn-ghost btn-sm" onClick={resend}>Send the email again</button>
        <button className="btn btn-ghost btn-sm" onClick={onBack}>Use a different email</button>
      </div>
    </div>
  );
}

/** Sign-up choices that must survive a trip to Google or an email link (read by /signup/finish). */
const OPTS = "mafoh_signup_opts";
export const saveSignupOpts = (o: { phone: string; wa: boolean; sms: boolean }) => { try { localStorage.setItem(OPTS, JSON.stringify(o)); } catch {} };
export const readSignupOpts = (): { phone: string; wa: boolean; sms: boolean } => {
  try { return { phone: "", wa: false, sms: false, ...JSON.parse(localStorage.getItem(OPTS) ?? "{}") }; } catch { return { phone: "", wa: false, sms: false }; }
};
export const clearSignupOpts = () => { try { localStorage.removeItem(OPTS); } catch {} };
