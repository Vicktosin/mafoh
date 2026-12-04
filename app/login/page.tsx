"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { loginAction, sendCodeAction } from "../actions/auth";

export default function Login() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [dev, setDev] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setErr("");
    if (!sent) {
      const r = await sendCodeAction(phone, "login");
      setBusy(false);
      if ("error" in r) return setErr(r.error);
      setSent(true); setDev(!!r.dev); return;
    }
    const r = await loginAction(phone, code);
    setBusy(false);
    if ("error" in r) return setErr(r.error);
    router.push("/home");
  };
  return (
    <div className="ob">
      <div className="row between"><Logo /><BackLink href="/" /></div>
      <div className="spacer" />
      <Foh mood="calm" size={88} />
      <h1 style={{ fontSize: 30 }}>Welcome back</h1>
      <p className="soft">Log in with the phone number you signed up with.</p>
      <label className="fl">Phone number
        <span className="row nowrap" style={{ gap: 8 }}><span className="inp" style={{ width: "auto", flex: "none" }}>+234</span>
          <input className="inp" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="803 000 0000" disabled={sent} /></span>
      </label>
      {sent && <label className="fl">Enter the 6-digit code<input className="inp" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder={dev ? "Development: any 6 digits" : "6 digits"} autoComplete="one-time-code" /></label>}
      <div className="err" role="alert">{err}</div>
      <button className="btn btn-primary btn-block" disabled={busy} onClick={go}>{sent ? "Log in" : "Send my code"}</button>
      <div className="spacer" />
      <p className="soft small" style={{ textAlign: "center" }}>New here? <Link href="/checkup">Take the free Check-up</Link> or <Link href="/goal">start for your career</Link>.</p>
    </div>
  );
}
