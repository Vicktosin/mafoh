"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePrefs, writePrefs } from "@mafoh/ui/prefs";
import { track } from "@mafoh/engagement/analytics";
import { consentAction, deleteAccountAction, deleteBusinessDataAction, savePrefsAction, saveProfileAction } from "../actions/profile";
import { logoutAction } from "../actions/auth";

export function ProfileView({ name: n0, phone, bizName: b0, paid, consent, certs, career = false }: { career?: boolean; name: string; phone: string; bizName: string; paid: boolean; consent: { whatsapp: boolean; sms: boolean }; certs: { code: string; cert: string }[] }) {
  const router = useRouter();
  const prefs = usePrefs();
  const [name, setName] = useState(n0);
  const [biz, setBiz] = useState(b0);
  const [msg, setMsg] = useState("");
  const [wa, setWa] = useState(consent.whatsapp);
  const [sms, setSms] = useState(consent.sms);
  const [confirm, setConfirm] = useState<"" | "data" | "account">("");
  const [delMsg, setDelMsg] = useState("");
  const pref = (p: Parameters<typeof writePrefs>[0]) => { writePrefs(p); savePrefsAction({ ...prefs, ...p }); };

  return (
    <>
      <div className="card stack" style={{ gap: 12 }}>
        <div className="row nowrap">
          <span className="av" style={{ width: 52, height: 52, fontSize: 20 }}>{(name || "M")[0].toUpperCase()}</span>
          <div className="stack" style={{ gap: 0, minWidth: 0 }}><strong style={{ fontSize: 18 }}>{name || "Mafoh learner"}</strong><span className="soft small">{phone}</span></div>
        </div>
        <label className="fl">First name<input className="inp" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
        <label className="fl">{career ? "Where you work (optional)" : "Business name"}<input className="inp" value={career && biz === "My work" ? "" : biz} maxLength={60} placeholder={career ? "Company name, or leave empty" : undefined} onChange={(e) => setBiz(e.target.value)} /></label>
        <button className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} onClick={async () => { const r = await saveProfileAction({ name, bizName: career ? biz.trim() || "My work" : biz }); setMsg("error" in r ? r.error ?? "" : "Saved."); router.refresh(); }}>Save</button>
        {msg && <span className="small" role="status" style={{ fontWeight: 600 }}>{msg}</span>}
      </div>

      <div className="card stack" style={{ gap: 6 }}>
        <strong>Your plan</strong>
        <span className="soft">{paid ? `Mafoh for ${career ? "Work" : "Business"} · lessons and simulators unlocked` : `Free plan · ${career ? "Career" : "Business"} Map, opportunities and the first 3 lessons`}</span>
        {!paid && <Link className="btn btn-primary btn-sm" href={career ? "/career/levels" : "/levels"} style={{ alignSelf: "flex-start" }}>Choose a level</Link>}
      </div>

      {certs.length > 0 && (
        <div className="card stack" style={{ gap: 8 }}>
          <strong>Certificates</strong>
          {certs.map((c) => <Link key={c.code} href={`/cert/${c.code}`} className="row between nowrap" style={{ textDecoration: "none" }}><span>{c.cert}</span><span className="chip mint">View</span></Link>)}
        </div>
      )}

      <div className="card stack" style={{ gap: 0 }}>
        <label className="toggle"><span>Dark mode</span><input type="checkbox" checked={prefs.theme === "dark"} onChange={(e) => pref({ theme: e.target.checked ? "dark" : "light" })} /></label>
        <label className="toggle"><span>Celebration sounds</span><input type="checkbox" checked={prefs.cheers !== false} onChange={(e) => pref({ cheers: e.target.checked })} /></label>
        <label className="toggle"><span>Sound effects and call audio</span><input type="checkbox" checked={!!prefs.sound} onChange={(e) => pref({ sound: e.target.checked })} /></label>
        <label className="toggle"><span>Low-data mode (no animations)</span><input type="checkbox" checked={!!prefs.lowdata} onChange={(e) => { pref({ lowdata: e.target.checked }); track("low_data_toggled", { on: e.target.checked }); }} /></label>
        <label className="toggle"><span>Reminders in the app</span><input type="checkbox" checked={prefs.notif !== false} onChange={(e) => pref({ notif: e.target.checked })} /></label>
        <label className="toggle"><span>Tips on WhatsApp</span><input type="checkbox" checked={wa} onChange={(e) => { setWa(e.target.checked); consentAction("whatsapp", e.target.checked); }} /></label>
        <label className="toggle" style={{ borderBottom: 0 }}><span>Reminders by SMS</span><input type="checkbox" checked={sms} onChange={(e) => { setSms(e.target.checked); consentAction("sms", e.target.checked); }} /></label>
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <strong>Your data</strong>
        <span className="soft small">{career ? "Your Check-up and practice runs are private to you and never used to train AI." : "Your Check-up, business data and practice runs are private to you and never used to train AI."}</span>
        {!career && <Link className="btn btn-ghost btn-sm" href="/data" style={{ alignSelf: "flex-start" }}>See and edit your business data</Link>}
        {!career && <button className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start", color: "var(--error)" }} onClick={async () => {
          if (confirm !== "data") { setConfirm("data"); setDelMsg("This deletes your uploaded files, what we read from them, your practice business and every practice run. Your lessons and certificates stay. Tap again to delete for good."); return; }
          await deleteBusinessDataAction(); setConfirm(""); setDelMsg("Your business data has been deleted."); router.refresh();
        }}>{confirm === "data" ? "Tap again to delete for good" : "Delete my business data"}</button>}
        <button className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start", color: "var(--error)" }} onClick={async () => {
          if (confirm !== "account") { setConfirm("account"); setDelMsg("This closes your account and deletes your data. It cannot be undone. Tap again to confirm."); return; }
          await deleteAccountAction(); router.push("/");
        }}>{confirm === "account" ? "Tap again to close my account" : "Close my account"}</button>
        <p className="soft small" role="status">{delMsg}</p>
      </div>

      <button className="btn btn-secondary" style={{ alignSelf: "flex-start" }} onClick={async () => { await logoutAction(); router.push("/"); }}>Log out</button>
    </>
  );
}
