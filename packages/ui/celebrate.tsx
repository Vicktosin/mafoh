"use client";
/**
 * Celebrations and gamification (phase 2, part 7).
 *  - small: a step or task (toast, small confetti burst, chime, Foh quick cheer); closes itself
 *  - medium: a lesson or mission (stars fill one by one with a ding each, XP, badges, confetti, Foh gestures)
 *  - big: a level or certificate (full screen, fireworks, fanfare, Foh with a medal, badge reveal)
 * Sounds are made with the Web Audio API (no files). Celebration sounds have their own switch (on by default).
 * Reduced motion and low-data mode keep the words and sounds but drop the moving parts.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Foh, type FohMood } from "./foh";
import { Icon } from "./icons";
import { readPrefs } from "./prefs";

/* ---------- sound ---------- */
let ctx: AudioContext | null = null;
const soundOn = () => { try { return readPrefs().cheers !== false; } catch { return true; } };
function audio() {
  if (typeof window === "undefined") return null;
  try { ctx = ctx ?? new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); return ctx; } catch { return null; }
}
function tone(freq: number, at: number, dur: number, type: OscillatorType = "sine", vol = 0.18) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, a.currentTime + at);
  g.gain.linearRampToValueAtTime(vol, a.currentTime + at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + at); o.stop(a.currentTime + at + dur + 0.05);
}
export type Sound = "pop" | "chime" | "star" | "fanfare" | "soft";
export function playSound(s: Sound) {
  if (!soundOn()) return;
  if (s === "pop") tone(660, 0, 0.12, "triangle", 0.12);
  if (s === "soft") { tone(523, 0, 0.25, "sine", 0.1); tone(659, 0.12, 0.3, "sine", 0.08); }
  if (s === "chime") { tone(784, 0, 0.35); tone(1047, 0.1, 0.45); }
  if (s === "star") { tone(1175, 0, 0.18, "triangle", 0.14); tone(1568, 0.07, 0.3, "sine", 0.1); }
  if (s === "fanfare") { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.35, "triangle", 0.15)); tone(1047, 0.6, 0.9, "sine", 0.16); tone(1319, 0.6, 0.9, "sine", 0.1); }
}

/* ---------- confetti ---------- */
const still = () => typeof window === "undefined" || document.documentElement.classList.contains("lowdata") || matchMedia("(prefers-reduced-motion: reduce)").matches;
export function confetti(power: "burst" | "rain" | "fireworks" = "burst") {
  if (still()) return;
  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:400";
  document.body.appendChild(cv);
  const dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext("2d"); if (!g) { cv.remove(); return; }
  g.scale(dpr, dpr);
  const COLS = ["#FF5B3A", "#FFC53D", "#1FC28B", "#B9A7FF", "#FF8A70", "#7FE5C0"];
  type P = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; round: boolean };
  const ps: P[] = [];
  const add = (x: number, y: number, n: number, sp: number, spread = Math.PI * 2, ang = -Math.PI / 2) => {
    for (let i = 0; i < n; i++) { const a = ang + (Math.random() - 0.5) * spread, v = sp * (0.4 + Math.random() * 0.8); ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, c: COLS[(Math.random() * COLS.length) | 0], round: Math.random() < 0.3 }); }
  };
  const T = power === "fireworks" ? 3200 : power === "rain" ? 2000 : 1300;
  if (power === "burst") add(W / 2, H * 0.45, W < 600 ? 70 : 110, 11);
  if (power === "rain") { add(0, H, 80, 16, 0.6, -Math.PI / 2.6); add(W, H, 80, 16, 0.6, -Math.PI + Math.PI / 2.6); }
  const t0 = performance.now();
  const shots = power === "fireworks" ? [0, 450, 900, 1400, 1900].map((d) => [d, Math.random() * W * 0.8 + W * 0.1, Math.random() * H * 0.35 + H * 0.1] as const) : [];
  let fired = 0, last = t0;
  const frame = (now: number) => {
    const el = now - t0, dt = Math.min(2, (now - last) / 16.7); last = now;
    while (fired < shots.length && el >= shots[fired][0]) { add(shots[fired][1], shots[fired][2], 90, 9); fired++; playSound("pop"); }
    g.clearRect(0, 0, W, H);
    const fade = el > T - 400 ? Math.max(0, (T - el) / 400) : 1;
    for (const p of ps) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.3 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      g.save(); g.globalAlpha = fade; g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
      if (p.round) { g.beginPath(); g.arc(0, 0, p.w / 2, 0, 6.3); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 2);
      g.restore();
    }
    if (el < T) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
  try { navigator.vibrate?.(power === "fireworks" ? [20, 60, 30, 60, 40] : [16]); } catch {}
}

/* ---------- Foh gestures: a little routine of moods ---------- */
export function FohDance({ moods, size, beat = 1100 }: { moods: FohMood[]; size: number; beat?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (moods.length < 2 || still()) return;
    const t = setInterval(() => setI((x) => (x + 1) % moods.length), beat);
    return () => clearInterval(t);
  }, [moods.length, beat]);
  return <span className="fo-dance" key={i}><Foh mood={moods[i]} size={size} /></span>;
}

export interface CelebrateProps {
  tier: "small" | "medium" | "big";
  title: string;
  sub?: string;
  stars?: number;
  xp?: { gained: number; total: number; rank: { n: number; name: string; next: number; into: number }; rankUp: boolean; badges: { id: string; title: string; text: string }[] };
  actions?: ReactNode;
  onClose?: () => void;
}

/** Stars that fill one by one, with a ding each. */
export function StarFill({ stars, size = 34 }: { stars: number; size?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const ts = [1, 2, 3].map((n) => setTimeout(() => { if (n <= stars) { setShown(n); playSound("star"); } }, 350 + n * 380));
    return () => ts.forEach(clearTimeout);
  }, [stars]);
  return (
    <span className="cb-stars" role="img" aria-label={`${stars} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <svg key={n} viewBox="0 0 24 24" width={size} height={size} className={n <= shown ? "on" : ""} aria-hidden="true">
          <path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
        </svg>
      ))}
    </span>
  );
}

function XpBar({ xp }: { xp: NonNullable<CelebrateProps["xp"]> }) {
  const pct = Math.min(100, Math.round((xp.rank.into / 150) * 100));
  return (
    <div className="stack" style={{ gap: 4, width: "100%" }}>
      <div className="row between nowrap small"><strong>+{xp.gained} XP</strong><span className="soft">{xp.rank.name} · {xp.total} XP</span></div>
      <div className="track thin mint"><b style={{ width: `${pct}%` }} /></div>
      {xp.rankUp && <span className="chip sun" style={{ alignSelf: "center" }}>New rank: {xp.rank.name}</span>}
    </div>
  );
}

export function Celebration(p: CelebrateProps) {
  useEffect(() => {
    if (p.tier === "small") { playSound("chime"); confetti("burst"); const t = setTimeout(() => p.onClose?.(), 2600); return () => clearTimeout(t); }
    if (p.tier === "medium") { playSound("chime"); confetti("rain"); }
    if (p.tier === "big") { playSound("fanfare"); confetti("fireworks"); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (p.tier === "small") {
    return (
      <div className="cb-toast" role="status" onClick={p.onClose}>
        <FohDance moods={["cheering", "proud"]} size={46} beat={700} />
        <span className="stack" style={{ gap: 0 }}><strong>{p.title}</strong>{p.sub && <span className="small">{p.sub}</span>}</span>
        {p.xp && p.xp.gained > 0 && <span className="chip mint">+{p.xp.gained} XP</span>}
      </div>
    );
  }
  const big = p.tier === "big";
  return (
    <div className={`overlay cb-${p.tier}`} role="dialog" aria-modal="true" aria-label={p.title}>
      <div className={`modal cb-card${big ? " big" : ""}`}>
        {big && <div className="cb-rays" aria-hidden="true" />}
        <FohDance moods={big ? ["proud", "cheering", "proud", "calm"] : ["cheering", "proud", "calm"]} size={big ? 140 : 110} />
        {p.stars != null && <StarFill stars={p.stars} size={big ? 40 : 34} />}
        <h2 style={{ fontSize: big ? 36 : 28 }}>{p.title}</h2>
        {p.sub && <p className="soft" style={{ fontSize: 16 }}>{p.sub}</p>}
        {p.xp && p.xp.gained > 0 && <XpBar xp={p.xp} />}
        {p.xp?.badges.map((b) => (
          <div key={b.id} className="cb-badge"><span className="cb-medal"><Icon name="check" size={18} /></span><span className="stack" style={{ gap: 0, textAlign: "left" }}><strong>New badge: {b.title}</strong><span className="small soft">{b.text}</span></span></div>
        ))}
        <div className="stack" style={{ width: "100%", gap: 6, marginTop: 6 }}>{p.actions ?? <button className="btn btn-primary btn-block" onClick={p.onClose}>Keep going</button>}</div>
      </div>
    </div>
  );
}
