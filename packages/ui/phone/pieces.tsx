"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Post } from "@mafoh/simulation/types";
import { appInfo, type ScreenAppId } from "./apps";

export interface PhoneBusiness {
  name: string;
  typeLabel: string;
  items: { n: string; p: number }[];
  hours: string;
  delivery: string;
  volume: number;
}

export interface TypingTarget { s: number; e: number; delay: number; dur: number }

export interface PhoneCtxValue {
  biz: PhoneBusiness;
  agentName: string;
  act: (v: string) => void;
  typing: TypingTarget | null;
  lowData: boolean;
  nCount: number;
  /** Big post tiles use an AI-made photo (see AiPhoto). */
  aiImages?: boolean;
}
export const PhoneCtx = createContext<PhoneCtxValue | null>(null);
export function usePhone(): PhoneCtxValue {
  const c = useContext(PhoneCtx);
  if (!c) throw new Error("usePhone outside PhonePlayer");
  return c;
}

export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");

export function AppIcon({ id, cls = "" }: { id: ScreenAppId; cls?: string }) {
  const a = appInfo(id);
  return (
    <span className={`hs-ic ${cls}`} style={{ background: a.bg }}>
      <svg viewBox="0 0 24 24" width={30} height={30} aria-hidden="true" dangerouslySetInnerHTML={{ __html: a.svg }} />
    </span>
  );
}

/** Status bar: time (opens the notification shade), count, signal, wifi and battery. */
export function StatusBar({ dark = false }: { dark?: boolean }) {
  const { act, nCount } = usePhone();
  return (
    <div className={`ph-status${dark ? " dk" : ""}`}>
      <button type="button" className="ph-st-l" onClick={() => act("shade")} aria-label="Open notifications">
        9:41
        {nCount > 0 && <b className="ph-ncount">{nCount}</b>}
      </button>
      <span className="ph-ic" aria-hidden="true">
        <svg viewBox="0 0 18 12" width="16" height="11"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="7" rx="1" /><rect x="10" y="2" width="3" height="10" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg viewBox="0 0 16 12" width="15" height="11"><path d="M8 11.5l2.3-2.6a3.3 3.3 0 0 0-4.6 0zM3.8 6.9a6 6 0 0 1 8.4 0l1.4-1.5a8 8 0 0 0-11.2 0zM.9 3.8a10.3 10.3 0 0 1 14.2 0L16 2.6A12 12 0 0 0 0 2.6z" /></svg>
        <svg viewBox="0 0 26 12" width="24" height="11"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="currentColor" /><rect x="2" y="2" width="16" height="8" rx="1.5" /><rect x="23.5" y="4" width="2" height="4" rx="1" /></svg>
      </span>
    </div>
  );
}

export function Chev({ light = false, cls = "" }: { light?: boolean; cls?: string }) {
  const { act } = usePhone();
  return (
    <button type="button" className={`chev${light ? " lt" : ""} ${cls}`} onClick={() => act("back")} aria-label="Back">
      ‹
    </button>
  );
}

export function PostTile({ p, big = false }: { p: Post; big?: boolean }) {
  const { biz, aiImages } = usePhone();
  const priced = p.type === "Offer" || p.type === "New in";
  const photo = useAiPhoto(big && !!aiImages ? `${p.item.n}|${biz.typeLabel}` : null);
  return (
    <div className={`ptile${photo ? " photo" : ""}`} style={{ background: p.pal[0], color: photo ? "#fff" : p.pal[1] }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- generated image, sized by CSS */}
      {photo && <img className="pphoto" src={photo} alt={`${p.item.n}, made by AI`} />}
      {photo && <span className="pai">Made by AI</span>}
      <span className="ptype">{p.type}</span>
      <span className="ptitle" style={{ fontSize: big ? 30 : 15 }}>{p.title}</span>
      <span className="pline">{p.line}</span>
      {priced && <span className="pprice">{naira(p.type === "Offer" ? p.item.p * 0.9 : p.item.p)}</span>}
      <span className="pbiz">{biz.name}</span>
    </div>
  );
}

export const HeartIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.3C1 8 3.4 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.6 0 6 3.5 4.5 7.2C19.5 16.4 12 21 12 21z" fill="#FF5B3A" /></svg>
);
export const BubbleIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg>
);

/**
 * Text typed letter by letter with a cursor (prototype typeLast). When `active` is false the
 * full text shows. In low-data mode the text appears at once, but the step keeps its duration.
 */
export function Typed({ text, active, delay, dur, lowData }: { text: string; active: boolean; delay: number; dur: number; lowData: boolean }) {
  const animate = active && !lowData && text.length >= 2;
  const [typed, setN] = useState(0);
  const n = animate ? typed : text.length;
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!animate) return;
    let iv: ReturnType<typeof setInterval> | undefined;
    const stepMs = Math.max(14, dur / text.length);
    const to = setTimeout(() => {
      let i = 0;
      iv = setInterval(() => {
        i++;
        setN(i);
        const b = ref.current?.closest(".ph-body");
        if (b) b.scrollTop = b.scrollHeight;
        if (i >= text.length && iv) clearInterval(iv);
      }, stepMs);
    }, delay);
    return () => {
      clearTimeout(to);
      if (iv) clearInterval(iv);
    };
  }, [text, animate, delay, dur]);
  const typing = animate && n < text.length;
  return (
    <span ref={ref} className={typing ? "typing-now" : undefined}>
      {text.slice(0, n)}
    </span>
  );
}

/**
 * One AI-made product photo for a post, in the free preview (founder: make the demo look real).
 * Mafoh's server makes it with the configured image model (/api/preview-image). Without one, the visitor's browser asks
 * the free keyless Pollinations service directly. Until it arrives, or if it fails, the flat tile shows. At most
 * MAX_PHOTOS different photos per visit, to stay inside the free daily allowance.
 */
const MAX_PHOTOS = 3;
const photoCache = new Map<string, string | null>();
const photoWait = new Map<string, Promise<string | null>>();

function loadImage(src: string) {
  return new Promise<string | null>((ok) => { const im = new Image(); im.onload = () => ok(src); im.onerror = () => ok(null); im.src = src; });
}

async function fetchPhoto(key: string): Promise<string | null> {
  const [item, type] = key.split("|");
  const q = new URLSearchParams({ item, type });
  const own = await loadImage(`/api/preview-image?${q}`);
  if (own) return own;
  const prompt = `Professional product advert photo of ${item} for a small ${type.toLowerCase()} business in Nigeria, bright natural light, clean background, appetising, high detail, no text`;
  return loadImage(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=768&nologo=true&model=flux&seed=${item.length * 97}`);
}

export function useAiPhoto(key: string | null) {
  const [src, setSrc] = useState<string | null>(() => (key ? photoCache.get(key) ?? null : null));
  useEffect(() => {
    if (!key || typeof window === "undefined") return;
    if (!photoWait.has(key)) {
      if (photoWait.size >= MAX_PHOTOS) return;
      photoWait.set(key, fetchPhoto(key).then((u) => { photoCache.set(key, u); return u; }));
    }
    let live = true;
    photoWait.get(key)!.then((u) => { if (live) setSrc(u); });
    return () => { live = false; };
  }, [key]);
  return src;
}
