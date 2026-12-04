"use client";
import { useEffect } from "react";

/** Celebration confetti (ported from the prototype's fireConfetti). Off in low-data mode and for reduced motion. */
export function Confetti() {
  useEffect(() => {
    if (document.documentElement.classList.contains("lowdata") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:80";
    document.body.appendChild(cv);
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    if (!ctx) { cv.remove(); return; }
    ctx.scale(dpr, dpr);
    const COLS = ["#FF5B3A", "#FFC53D", "#1FC28B", "#B9A7FF", "#FF8A70", "#FFE08A", "#7FE5C0", "#1A1B3A"];
    type P = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; tilt: number; vt: number; w: number; h: number; c: string; shape: string; drag: number };
    const parts: P[] = [];
    const n = W < 600 ? 170 : 240;
    const add = (x: number, y: number, ang: number, spread: number, speed: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const a = ang + (Math.random() - 0.5) * spread, v = speed * (0.55 + Math.random() * 0.6), r = Math.random();
        const shape = r < 0.5 ? "rect" : r < 0.72 ? "circle" : r < 0.9 ? "ribbon" : "star";
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.35, tilt: Math.random() * 6.3, vt: 0.08 + Math.random() * 0.12,
          w: shape === "ribbon" ? 6 : 9 + Math.random() * 7, h: shape === "ribbon" ? 22 + Math.random() * 14 : 12 + Math.random() * 9, c: COLS[(Math.random() * COLS.length) | 0], shape, drag: shape === "circle" ? 0.986 : 0.978 });
      }
    };
    const sp = H / 30;
    add(0, H * 0.98, -Math.PI / 2.6, 0.55, sp * 1.1, Math.round(n * 0.36));
    add(W, H * 0.98, -Math.PI + Math.PI / 2.6, 0.55, sp * 1.1, Math.round(n * 0.36));
    add(W / 2, H * 0.38, -Math.PI / 2, Math.PI * 1.9, sp * 0.5, Math.round(n * 0.28));
    const star = (r: number) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); };
    const T = 1450, t0 = performance.now();
    let last = t0, raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(2.2, (now - last) / 16.67); last = now; const el = now - t0;
      ctx.clearRect(0, 0, W, H);
      const fade = el > T - 380 ? Math.max(0, (T - el) / 380) : 1;
      for (const p of parts) {
        p.vx *= Math.pow(p.drag, dt); p.vy = p.vy * Math.pow(p.drag, dt) + 0.34 * dt; p.vx += Math.sin(p.tilt) * 0.06 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.tilt += p.vt * dt;
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
        const flip = Math.cos(p.tilt);
        if (p.shape === "rect") { ctx.scale(1, flip); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        else if (p.shape === "circle") { ctx.beginPath(); ctx.ellipse(0, 0, p.w / 2, Math.abs((p.w / 2) * flip) + 0.6, 0, 0, 6.3); ctx.fill(); }
        else if (p.shape === "ribbon") { ctx.beginPath(); ctx.moveTo(-2, -p.h / 2); ctx.quadraticCurveTo(4 * flip, 0, -2, p.h / 2); ctx.lineTo(2, p.h / 2); ctx.quadraticCurveTo(4 * flip + 4, 0, 2, -p.h / 2); ctx.closePath(); ctx.fill(); }
        else { ctx.scale(1, Math.abs(flip) * 0.6 + 0.4); star(p.w * 0.75); }
        ctx.restore();
      }
      if (el < T) raf = requestAnimationFrame(frame); else cv.remove();
    };
    raf = requestAnimationFrame(frame);
    try { navigator.vibrate?.([18, 40, 28]); } catch {}
    return () => { cancelAnimationFrame(raf); cv.remove(); };
  }, []);
  return null;
}
