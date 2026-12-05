"use client";
import { useEffect, useState } from "react";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** PWA install prompt (spec 14.9). On iPhone, explains Add to Home Screen. */
export function InstallButton() {
  const [ev, setEv] = useState<PromptEvent | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const f = (e: Event) => { e.preventDefault(); setEv(e as PromptEvent); };
    window.addEventListener("beforeinstallprompt", f);
    return () => window.removeEventListener("beforeinstallprompt", f);
  }, []);
  return (
    <>
      <button className="btn btn-primary btn-block btn-sm" onClick={async () => {
        if (ev) { await ev.prompt(); const c = await ev.userChoice; setMsg(c.outcome === "accepted" ? "Installed" : ""); setEv(null); }
        else setMsg("In your browser menu, tap Add to Home Screen.");
      }}>Install</button>
      {msg && <span style={{ fontSize: 12 }} role="status">{msg}</span>}
    </>
  );
}
