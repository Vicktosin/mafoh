"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

/** `cheers`: celebration sounds (on unless switched off). `sound`: call audio and other sound effects (off by default). */
export interface Prefs { theme?: "light" | "dark"; lowdata?: boolean; sound?: boolean; notif?: boolean; cheers?: boolean }
const KEY = "mafoh-prefs";

export function readPrefs(): Prefs {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}") as Prefs; } catch { return {}; }
}
export function writePrefs(p: Prefs) {
  const next = { ...readPrefs(), ...p };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  document.documentElement.setAttribute("data-theme", next.theme ?? "light");
  document.documentElement.classList.toggle("lowdata", !!next.lowdata);
  window.dispatchEvent(new Event("mafoh-prefs"));
}

export function usePrefs(): Prefs {
  const [p, setP] = useState<Prefs>({});
  useEffect(() => {
    const f = () => setP(readPrefs());
    f();
    window.addEventListener("mafoh-prefs", f);
    return () => window.removeEventListener("mafoh-prefs", f);
  }, []);
  return p;
}

export function ThemeButton() {
  const p = usePrefs();
  const dark = p.theme === "dark";
  return (
    <button className="themebtn" onClick={() => writePrefs({ theme: dark ? "light" : "dark" })} aria-label={`Theme: ${dark ? "Dark" : "Light"}. Tap to change.`}>
      <Icon name={dark ? "moon" : "sun"} /> {dark ? "Dark" : "Light"}
    </button>
  );
}

export function BackLink({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link className="btn btn-ghost btn-sm" href={href}>
      <Icon name="back" size={18} /> {label}
    </Link>
  );
}
