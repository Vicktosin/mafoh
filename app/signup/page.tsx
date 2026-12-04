"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { sendCodeAction, signupAction } from "../actions/auth";

export default function Signup() {
  const { s, set } = useFunnel();
  const router = useRouter();
  const biz = true; // Business mode build: sign-up follows the Check-up.
  const [sent, setSent] = useState(false);
  const [dev, setDev] = useState(false);
  const [code, setCode] = useState("");
  const [wa, setWa] = useState(false);
  const [sms, setSms] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!s.ownerName.trim()) return setErr("Add your first name.");
    if (biz && !s.bizName.trim()) return setErr("Add your business name.");
    if (s.phone.replace(/\D/g, "").length < 10) return setErr("Enter a phone number with 10 digits, like 803 000 0000.");
    setBusy(true); setErr("");
    track("signup_started", {});
    const r = await sendCodeAction(s.phone, "signup");
    setBusy(false);
    if ("error" in r) return setErr(r.error);
    setSent(true); setDev(!!r.dev);
  };
  const verify = async () => {
    if (!/^\d{6}$/.test(code)) return setErr("Enter the 6-digit code.");
    setBusy(true); setErr("");
    const r = await signupAction({ phone: s.phone, code, name: s.ownerName, bizName: s.bizName, biz, goal: s.goal, answers: { type: s.answers.type ?? null, size: s.answers.size ?? null, channels: s.answers.channels }, waOptIn: wa, smsOptIn: sms });
    setBusy(false);
    if ("error" in r) return setErr(r.error);
    track("signup_completed", { method: "phone" });
    router.push("/welcome/twin");
  };

  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="chip mint"><Icon name="check" /> Check-up done</span></div>
      <Foh mood="cheering" size={80} />
      <h1 style={{ fontSize: 30 }}>Your Business Map is ready. Where should we save it?</h1>
      <p className="soft">So you can come back to your map, your opportunities and your results anytime.</p>
      <div className="stack" style={{ gap: 12 }}>
        <label className="fl">Your first name<input className="inp" autoComplete="given-name" value={s.ownerName} onChange={(e) => set({ ownerName: e.target.value })} placeholder="For example: Grace" maxLength={40} /></label>
        <label className="fl">Business name<input className="inp" value={s.bizName} onChange={(e) => set({ bizName: e.target.value })} placeholder="For example: Grace Pharmacy" maxLength={60} /></label>
        <label className="fl">Phone number
          <span className="row nowrap" style={{ gap: 8 }}><span className="inp" style={{ width: "auto", flex: "none" }}>+234</span>
            <input className="inp" inputMode="tel" autoComplete="tel-national" value={s.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="803 000 0000" disabled={sent} /></span>
        </label>
        {sent && (
          <>
            <label className="fl">Enter the 6-digit code we sent by SMS
              <input className="inp" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder={dev ? "Development: any 6 digits" : "6 digits"} autoComplete="one-time-code" />
            </label>
            <button className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }} onClick={send}>Resend code</button>
          </>
        )}
        <label className="cb"><input type="checkbox" checked={wa} onChange={(e) => setWa(e.target.checked)} /><span>Send me tips and reminders on WhatsApp</span></label>
        <label className="cb"><input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} /><span>Send me reminders by SMS</span></label>
      </div>
      <p className="soft small">By continuing you agree to our terms and to Mafoh processing your answers to run the service, under the Nigeria Data Protection Act. Your answers are encrypted and never used to train AI. You can stop messages anytime and delete your data in one tap.</p>
      <div className="err" role="alert">{err}</div>
      <button className="btn btn-primary btn-block" disabled={busy} onClick={sent ? verify : send}>{sent ? "Verify and see my map" : "Send my code"}</button>
      <Link className="btn btn-ghost btn-block" href="/login">I already have an account</Link>
    </div>
  );
}
