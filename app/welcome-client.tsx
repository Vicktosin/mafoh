"use client";
import { useEffect, useState } from "react";
import { track } from "@mafoh/engagement/analytics";

const WORDS = ["Mafoh.", "Atụla egwu.", "Kada ka ji tsoro.", "No shaking."];

export function RotatingWords() {
  const [k, setK] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("lowdata")) return;
    const t = setInterval(() => setK((x) => (x + 1) % WORDS.length), 1600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hero-ml" aria-label="Mafoh means don't be afraid. In Igbo: Atụla egwu. In Hausa: Kada ka ji tsoro. In Pidgin: No shaking.">
      {WORDS.map((w, i) => (
        <span key={w} className={i === k ? "on" : ""} aria-hidden="true">{w}</span>
      ))}
    </div>
  );
}

/** Captures UTM on arrival (spec 4, Welcome rules) and sends landing_viewed. */
export function TrackLanding() {
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const utm: Record<string, string> = {};
    q.forEach((v, key) => { if (key.startsWith("utm_")) utm[key] = v.slice(0, 200); });
    if (Object.keys(utm).length) try { sessionStorage.setItem("mafoh-utm", JSON.stringify(utm)); } catch {}
    track("landing_viewed", { utm });
  }, []);
  return null;
}
