"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { completeSignupAction, testLoginAction } from "../actions/auth";
import { PhoneField, fullPhone } from "../components/phone-field";
import { EmailCode, GoogleButton, OrLine, clearSignupOpts, saveSignupOpts } from "../components/auth";
import { authError, callbackUrl, supabase, supabaseReady } from "../lib/supabase-browser";

export default function Signup() {
  const { s, set } = useFunnel();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [codeStep, setCodeStep] = useState(false);
  const [wa, setWa] = useState(false);
  const [sms, setSms] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [dial, setDial] = useState("234");
  const phone = s.phone.trim() ? fullPhone(dial, s.phone) : "";
  const hasPhone = !!s.phone.replace(/\D/g, "");

  const profile = () => ({ name: s.ownerName, bizName: s.bizName, phone, goal: s.goal, answers: { type: s.answers.type ?? null, size: s.answers.size ?? null, channels: s.answers.channels }, waOptIn: wa, smsOptIn: sms && hasPhone });
  const keepOpts = () => saveSignupOpts({ phone, wa, sms: sms && hasPhone });

  /** Signed in: save the Mafoh account, business and Check-up, then continue. */
  const finish = async (method: string) => {
    const r = await completeSignupAction(profile());
    if ("error" in r) { setBusy(false); return setErr(r.error); }
    clearSignupOpts();
    track("signup_completed", { method });
    router.push("/welcome/twin");
  };

  const details = () => {
    if (!s.ownerName.trim()) return "Add your first name.";
    if (!s.bizName.trim()) return "Add your business name.";
    if (hasPhone && s.phone.replace(/\D/g, "").length < (dial === "234" ? 10 : 6)) return dial === "234" ? "Enter a phone number with 10 digits, like 803 000 0000, or leave it empty." : "Enter your full phone number, or leave it empty.";
    return "";
  };

  const start = async () => {
    const bad = details();
    if (bad) return setErr(bad);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr("Enter your email address.");
    if (supabaseReady && password.length < 8) return setErr("Choose a password with at least 8 characters.");
    setBusy(true); setErr("");
    track("signup_started", {});
    if (!supabaseReady) {
      const t = await testLoginAction(email, s.ownerName);
      if ("error" in t) { setBusy(false); return setErr(t.error); }
      return finish("test");
    }
    keepOpts();
    const { data, error } = await supabase().auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: callbackUrl("/signup/finish"), data: { full_name: s.ownerName.trim() } } });
    if (error) { setBusy(false); return setErr(authError(error.message)); }
    if (data.session) return finish("email");
    // Supabase hides whether an email is taken: a user with no identities means it already has an account.
    if (data.user && !data.user.identities?.length) { setBusy(false); return setErr("This email already has an account. Log in instead."); }
    setBusy(false); setCodeStep(true);
  };

  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="chip mint"><Icon name="check" /> Check-up done</span></div>
      <Foh mood="cheering" size={80} />
      <h1 style={{ fontSize: 30 }}>Your Business Map is ready. Where should we save it?</h1>
      <p className="soft">So you can come back to your map, your opportunities and your results anytime.</p>
      {codeStep ? (
        <EmailCode email={email.trim()} onVerified={() => finish("email")} onBack={() => { setCodeStep(false); setErr(""); }} />
      ) : (
        <>
          <div className="stack" style={{ gap: 12 }}>
            <label className="fl">Your first name<input className="inp" autoComplete="given-name" value={s.ownerName} onChange={(e) => set({ ownerName: e.target.value })} placeholder="For example: Grace" maxLength={40} /></label>
            <label className="fl">Business name<input className="inp" value={s.bizName} onChange={(e) => set({ bizName: e.target.value })} placeholder="For example: Grace Pharmacy" maxLength={60} /></label>
            {supabaseReady && (
              <>
                <GoogleButton next="/signup/finish" before={() => { const bad = details(); if (bad) { setErr(bad); return false; } keepOpts(); }} onError={setErr} />
                <OrLine />
              </>
            )}
            <label className="fl">Email<input className="inp" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
            {supabaseReady
              ? <label className="fl">Password<input className="inp" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
              : <p className="soft small">Development: Supabase is not set up, so this is a test sign-up with no password.</p>}
            <PhoneField label="Phone number (optional, for WhatsApp reminders)" dial={dial} onDial={setDial} value={s.phone} onChange={(v) => set({ phone: v })} />
            <label className="cb"><input type="checkbox" checked={wa} onChange={(e) => setWa(e.target.checked)} /><span>Send me tips and reminders on WhatsApp</span></label>
            {hasPhone && <label className="cb"><input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} /><span>Send me reminders by SMS</span></label>}
          </div>
          <p className="soft small">By continuing you agree to our terms and to Mafoh processing your answers to run the service, under the Nigeria Data Protection Act and the data laws of your country. Your answers are encrypted and never used to train AI. You can stop messages anytime and delete your data in one tap.</p>
          <div className="err" role="alert">{err}</div>
          <button className="btn btn-primary btn-block" disabled={busy} onClick={start}>Create my account and see my map</button>
          <Link className="btn btn-ghost btn-block" href="/login">I already have an account</Link>
        </>
      )}
    </div>
  );
}
