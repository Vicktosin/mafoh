"use client";
/**
 * Lesson video step (spec 6.1). Videos are embedded from YouTube (nothing is uploaded or stored).
 * Plays the lesson's parts in order (main video, then a second video if there is one), resumes where the learner
 * stopped, unlocks Continue when the last part ends, and explains clearly when a video cannot play here.
 */
import { useEffect, useRef, useState } from "react";
import { Foh, Icon } from "@mafoh/ui";

export interface Seg { id: string; startS: number; endS: number; note: string | null; video: { source: string; url: string | null; title: string | null; channel: string | null } | null }


export function youTubeId(url: string) {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}

/** Seconds into the lesson (across parts) for a moment in one part's video. */
export function lessonPos(segs: Seg[], part: number, t: number) {
  let acc = 0;
  for (let i = 0; i < part; i++) acc += segs[i].endS - segs[i].startS;
  return acc + Math.max(0, t - segs[part].startS);
}

/** Which part and which second of its video a lesson position points to. */
function locate(segs: Seg[], pos: number) {
  let left = Math.max(0, pos);
  for (let i = 0; i < segs.length; i++) {
    const d = segs[i].endS - segs[i].startS;
    if (left < d - 2) return { part: i, t: segs[i].startS + left };
    left -= d;
  }
  return { part: 0, t: segs[0]?.startS ?? 0 };
}

/* ---------- YouTube player API ---------- */

interface YTPlayer { getCurrentTime(): number; destroy(): void }
interface YTNamespace { Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer; PlayerState: { ENDED: number } }
declare global { interface Window { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void } }

let apiPromise: Promise<YTNamespace> | null = null;
function loadYouTube(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); if (window.YT) resolve(window.YT); };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      s.onerror = () => { apiPromise = null; reject(new Error("YouTube did not load")); };
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}

/** Why a YouTube video failed, in plain words. Codes: https://developers.google.com/youtube/iframe_api_reference#onError */
function failText(code: string) {
  if (code === "101" || code === "150" || code === "153") return "The creator does not allow this video to play outside YouTube.";
  if (code === "100") return "This video has been removed or made private.";
  if (code === "load") return "The video could not load. Check your connection and try again.";
  return "This video cannot play here right now.";
}

function YouTubeClip({ videoId, start, end, onTime, onEnded, onFail }: { videoId: string; start: number; end: number; onTime: (t: number) => void; onEnded: () => void; onFail: (code: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const cb = useRef({ onTime, onEnded, onFail });
  useEffect(() => { cb.current = { onTime, onEnded, onFail }; });
  useEffect(() => {
    const box = host.current;
    let player: YTPlayer | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let alive = true, ended = false;
    const finish = () => { if (!ended) { ended = true; cb.current.onEnded(); } };
    const slow = setTimeout(() => { if (alive) cb.current.onFail("load"); }, 20000);
    loadYouTube().then((YT) => {
      if (!alive || !box) return;
      const el = document.createElement("div");
      box.appendChild(el);
      player = new YT.Player(el, {
        host: "https://www.youtube-nocookie.com", videoId, width: "100%", height: "100%",
        playerVars: { start, end, cc_load_policy: 1, rel: 0, playsinline: 1 },
        events: {
          onReady: () => clearTimeout(slow),
          onStateChange: (e: { data: number }) => { if (e.data === YT.PlayerState.ENDED) finish(); },
          onError: (e: { data: number }) => { clearTimeout(slow); if (alive) cb.current.onFail(String(e.data)); },
        },
      });
      timer = setInterval(() => {
        const t = player?.getCurrentTime?.();
        if (typeof t !== "number" || t <= 0) return;
        cb.current.onTime(t);
        if (t >= end - 1) finish();
      }, 1000);
    }).catch(() => { clearTimeout(slow); if (alive) cb.current.onFail("load"); });
    return () => {
      alive = false;
      clearTimeout(slow);
      clearInterval(timer);
      try { player?.destroy(); } catch { /* already gone */ }
      if (box) box.innerHTML = "";
    };
  }, [videoId, start, end]);
  return <div ref={host} className="video yt" />;
}

/* ---------- the video step ---------- */

export function VideoStep({ segs, mins, from, onWatched, onPos }: { segs: Seg[]; mins: number; from: number; onWatched: () => void; onPos: (s: number) => void }) {
  const real = segs.filter((s) => s.video?.url);
  // "Rewatch this part" returns to the Learn step, which mounts this component again at the new `from`.
  const at = locate(real, from);
  const [part, setPart] = useState(at.part);
  const [startAt, setStartAt] = useState(at.t);
  const [fail, setFail] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  // No video for this lesson (yet): say so plainly and let the learner go straight on. Never show a fake player.
  if (!real.length) {
    return (
      <div className="stack" style={{ gap: 10 }}>
        <div className="feedback"><Foh mood="reassuring" size={40} /><span>This lesson has no video. You learn it by doing, so let&apos;s go straight in</span></div>
        <button className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} onClick={onWatched}><Icon name="check" /> I&apos;m ready</button>
      </div>
    );
  }

  const seg = real[part];
  const v = seg.video!;
  const next = () => {
    setFail(null);
    if (part + 1 < real.length) { setPart(part + 1); setStartAt(real[part + 1].startS); onPos(lessonPos(real, part + 1, real[part + 1].startS)); }
    else onWatched();
  };
  const yt = youTubeId(v.url!);
  const credit = [v.channel ? `Video by ${v.channel}${yt ? " on YouTube" : ""}` : null, `${mins} min`, "captions on"].filter(Boolean).join(" · ");

  return (
    <div className="stack" style={{ gap: 8 }}>
      {real.length > 1 && <span className="soft small" style={{ fontWeight: 700 }}>Video {part + 1} of {real.length}{v.title ? ` · ${v.title}` : ""}</span>}
      {fail ? (
        <div className="video" style={{ cursor: "default" }} role="alert">
          <div className="stack" style={{ gap: 10, padding: 20, textAlign: "center", color: "var(--on-deep)" }}>
            <strong>{failText(fail)}</strong>
            <div className="row" style={{ justifyContent: "center" }}>
              {fail === "load" && <button className="btn btn-secondary btn-sm" onClick={() => { setFail(null); setRetry(retry + 1); }}>Try again</button>}
              <button className="btn btn-ghost btn-sm" onClick={next}>{part + 1 < real.length ? "Go to the next video" : "Continue without the video"}</button>
            </div>
          </div>
        </div>
      ) : yt ? (
        <YouTubeClip key={`${seg.id}-${startAt}-${retry}`} videoId={yt} start={Math.floor(startAt)} end={seg.endS}
          onTime={(t) => onPos(Math.floor(lessonPos(real, part, t)))} onEnded={next} onFail={setFail} />
      ) : (
        <video key={seg.id} className="video" controls preload="metadata" src={`${v.url}#t=${startAt},${seg.endS}`}
          onTimeUpdate={(e) => { const t = e.currentTarget.currentTime; onPos(Math.floor(lessonPos(real, part, t))); if (t >= seg.endS - 1) next(); }}
          onEnded={next} onError={() => setFail("load")} />
      )}
      <span className="soft small">{credit} · resumes where you stopped</span>
      {seg.note && <div className="out"><span className="over" style={{ display: "block", marginBottom: 4 }}>Also good to know</span>{seg.note}</div>}
    </div>
  );
}
