"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@mafoh/ui";
import { start2faAction, verify2faAction } from "../../actions/admin";

export default function TwoFactor() {
  const router = useRouter();
  const [state, setState] = useState<{ enrolled: boolean; secret?: string; url?: string } | null>(null);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { start2faAction().then((r) => ("error" in r ? setErr(r.error ?? "") : setState(r))); }, []);
  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="chip line">Admin</span></div>
      <div className="spacer" />
      <h1 style={{ fontSize: 28 }}>Confirm it&apos;s you</h1>
      {state && !state.enrolled && (
        <div className="card stack" style={{ gap: 8 }}>
          <strong>Set up two-step sign-in</strong>
          <span className="soft">In your authenticator app (Google Authenticator, Microsoft Authenticator or similar), add an account with this key:</span>
          <code style={{ fontSize: 18, fontWeight: 700, letterSpacing: ".08em", wordBreak: "break-all" }}>{state.secret}</code>
          <a className="btn btn-ghost btn-sm" href={state.url} style={{ alignSelf: "flex-start" }}>Open in my authenticator app</a>
        </div>
      )}
      <label className="fl">6-digit code from your authenticator app<input className="inp" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoComplete="one-time-code" /></label>
      <div className="err" role="alert">{err}</div>
      <button className="btn btn-primary btn-block" disabled={!state} onClick={async () => { const r = await verify2faAction(code); if ("error" in r) setErr(r.error ?? ""); else router.push("/admin"); }}>Continue</button>
      <div className="spacer" />
    </div>
  );
}
