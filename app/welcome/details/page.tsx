"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { detailsAction, saveDetailsAction } from "../../actions/auth";
import { setTrackAction } from "../../actions/funnel";
import { PhoneField, fullPhone } from "../../components/phone-field";

type Field = "name" | "bizName" | "phone";

/** Step 3 of the funnel, right after creating the account: who you are and what your business is called. */
export default function Details() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  const [name, setName] = useState("");
  const [bizName, setBizName] = useState("");
  const [local, setLocal] = useState("");
  const [dial, setDial] = useState("234");
  const [wa, setWa] = useState(false);
  const [sms, setSms] = useState(false);
  const [err, setErr] = useState<{ field?: Field; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null), bizRef = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);
  const hasPhone = !!local.replace(/\D/g, "");
  // Careers: no business. "Where you work" is optional and stands in for the business name.
  const career = s.track === "career";

  // Fill in what we already know: the name from Google, anything typed earlier on this device.
  useEffect(() => {
    if (!ready || loaded.current) return;
    loaded.current = true;
    detailsAction().then((d) => {
      if (!d) { router.replace("/login?next=%2Fwelcome%2Fdetails"); return; }
      setName((v) => v || d.name || s.ownerName);
      setBizName((v) => v || d.bizName || (s.track === "career" ? s.company : s.bizName));
    });
  }, [ready, router, s.ownerName, s.bizName, s.track, s.company]);

  const fail = (field: Field, text: string) => { setErr({ field, text }); if (field !== "phone") (field === "name" ? nameRef : bizRef).current?.focus(); };

  const save = async () => {
    if (!name.trim()) return fail("name", "Add your first name.");
    if (!career && !bizName.trim()) return fail("bizName", "Add your business name.");
    if (hasPhone && local.replace(/\D/g, "").length < (dial === "234" ? 10 : 6)) return fail("phone", dial === "234" ? "Enter 10 digits, like 803 000 0000, or leave it empty." : "Enter your full number, or leave it empty.");
    setBusy(true); setErr(null);
    const r = await saveDetailsAction({ name, bizName: career ? bizName.trim() || "My work" : bizName, phone: hasPhone ? fullPhone(dial, local) : undefined, waOptIn: wa, smsOptIn: sms, answers: { type: s.answers.type ?? null, size: s.answers.size ?? null, channels: s.answers.channels } });
    if ("error" in r) { setBusy(false); return setErr({ field: r.error.toLowerCase().includes("phone") ? "phone" : undefined, text: r.error }); }
    if (career) {
      set({ ownerName: name.trim(), company: bizName.trim() });
      await setTrackAction("career");
      const n = new URLSearchParams(location.search).get("next");
      router.push(n && n.startsWith("/") && !n.startsWith("//") && n !== "/home" && n !== "/checkup/building" ? n : "/career/map");
      return;
    }
    set({ ownerName: name.trim(), bizName: bizName.trim() });
    const next = new URLSearchParams(location.search).get("next");
    // First time with a Check-up: meet the twin, then the map. Otherwise go where they were heading.
    // After a Check-up, the twin intro comes before the map, whichever way they signed in.
    const safe = next && next.startsWith("/") && !next.startsWith("//") && next !== "/home" ? next : null;
    router.push(s.answers.type != null && (!safe || safe === "/checkup/building") ? "/welcome/twin" : safe ?? "/home");
  };

  const msg = (f: Field) => (err?.field === f ? <span className="small" role="alert" style={{ color: "var(--error)", fontWeight: 600 }}>{err.text}</span> : null);
  const red = (f: Field) => (err?.field === f ? { borderColor: "var(--error)" } : undefined);
  const clear = (f: Field) => { if (err?.field === f) setErr(null); };

  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="soft small">Almost there</span></div>
      <Foh mood="calm" size={80} />
      <h1 style={{ fontSize: 30 }}>{career ? "Tell us about you" : "Tell us about you and your business"}</h1>
      <p className="soft">{career ? "Your Career Map, lessons and practice simulations will use your name." : "Your map, lessons and practice customers will use your business name."}</p>
      <div className="stack" style={{ gap: 12 }}>
        <label className="fl">Your first name
          <input ref={nameRef} className="inp" autoComplete="given-name" value={name} onChange={(e) => { setName(e.target.value); clear("name"); }} placeholder="For example: Grace" maxLength={40} aria-invalid={err?.field === "name"} style={red("name")} />
          {msg("name")}
        </label>
        <label className="fl">{career ? "Where you work (optional)" : "Business name"}
          <input ref={bizRef} className="inp" autoComplete="organization" value={bizName} onChange={(e) => { setBizName(e.target.value); clear("bizName"); }} placeholder={career ? "Company name, or leave empty" : "For example: Grace Pharmacy"} maxLength={60} aria-invalid={err?.field === "bizName"} style={red("bizName")} />
          {msg("bizName")}
        </label>
        <PhoneField label="WhatsApp number (optional, for tips and reminders)" dial={dial} onDial={setDial} value={local} onChange={(v) => { setLocal(v); clear("phone"); }} />
        {msg("phone")}
        {hasPhone && (
          <>
            <label className="cb"><input type="checkbox" checked={wa} onChange={(e) => setWa(e.target.checked)} /><span>Send me tips and reminders on WhatsApp</span></label>
            <label className="cb"><input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} /><span>Send me reminders by SMS</span></label>
          </>
        )}
      </div>
      {err && !err.field && <div className="err" role="alert">{err.text}</div>}
      <div className="spacer" />
      <button className="btn btn-primary btn-block" disabled={busy} onClick={save}>{busy ? "Saving..." : "Continue"}</button>
    </div>
  );
}
