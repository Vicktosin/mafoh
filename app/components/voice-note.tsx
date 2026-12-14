"use client";
/**
 * Voice note to text. The owner speaks; the words land in the text box, where they can fix them before going on.
 *
 * Privacy (founder rule): the audio is transcribed, used, and discarded at once. Nothing is saved or kept anywhere.
 * With the browser's own speech recognition (Chrome, Edge, Safari) Mafoh's code never touches the audio at all.
 * Browsers without it record the clip, send it once to /api/transcribe and drop it as soon as it is sent; the server
 * transcribes it within that request and keeps nothing. Only the text lands in the answer box.
 */
import { useEffect, useRef, useState } from "react";
import { Icon } from "@mafoh/ui";

type State = "idle" | "listening" | "working";
const MAX_SECONDS = 90;

// Browser speech recognition, which TypeScript's DOM types do not include.
interface SpeechResultEvent { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }
interface SpeechRec {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: SpeechResultEvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
const speechRec = (): (new () => SpeechRec) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export function VoiceNote({ onText, label = "Record a voice note" }: { onText: (text: string) => void; label?: string }) {
  const [state, setState] = useState<State>("idle");
  const [live, setLive] = useState("");
  const [msg, setMsg] = useState("");
  const [secs, setSecs] = useState(0);
  const rec = useRef<SpeechRec | null>(null);
  const media = useRef<MediaRecorder | null>(null);
  const finalText = useRef("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelled = useRef(false);

  const stopTimer = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
  const startTimer = (onMax: () => void) => {
    setSecs(0);
    timer.current = setInterval(() => setSecs((s) => { if (s + 1 >= MAX_SECONDS) onMax(); return s + 1; }), 1000);
  };

  // Stop everything if the owner leaves the question mid-recording. Nothing is kept.
  useEffect(() => () => {
    cancelled.current = true;
    stopTimer();
    rec.current?.abort();
    if (media.current && media.current.state !== "inactive") media.current.stop();
  }, []);

  const done = (text: string, note?: string) => {
    stopTimer();
    setState("idle"); setLive("");
    const t = text.trim();
    if (t) { onText(t); setMsg(note ?? "Done. Check the words above and fix anything we got wrong."); }
    else setMsg(note ?? "We didn't catch any words. Try again a bit closer to the phone, or type instead.");
  };

  const startBrowser = (SR: new () => SpeechRec) => {
    const r = new SR();
    r.lang = navigator.language?.startsWith("en") ? navigator.language : "en-NG";
    r.continuous = true;
    r.interimResults = true;
    finalText.current = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText.current += `${res[0].transcript} `;
        else interim += res[0].transcript;
      }
      setLive(`${finalText.current}${interim}`.trim());
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { r.abort(); rec.current = null; stopTimer(); setState("idle"); setMsg("Mafoh needs your microphone for voice notes. Allow it in your browser settings, or type instead."); }
      else if (e.error === "network") { r.abort(); rec.current = null; stopTimer(); setState("idle"); setMsg("Voice notes need an internet connection. Check it and try again, or type instead."); }
    };
    r.onend = () => { if (rec.current === r) { rec.current = null; if (!cancelled.current) done(finalText.current); } };
    rec.current = r;
    r.start();
    setState("listening");
    startTimer(() => r.stop());
  };

  const startRecorder = async () => {
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setMsg("Mafoh needs your microphone for voice notes. Allow it in your browser settings, or type instead."); return; }
    const chunks: Blob[] = [];
    const m = new MediaRecorder(stream);
    m.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    m.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      media.current = null;
      if (cancelled.current) return;
      stopTimer();
      setState("working");
      // Hand the clip straight to the request and drop every reference to it: nothing is kept on the device.
      const type = m.mimeType || "audio/webm";
      let fd: FormData | null = new FormData();
      fd.append("audio", new Blob(chunks, { type }), `note.${type.includes("mp4") ? "mp4" : type.includes("ogg") ? "ogg" : "webm"}`);
      chunks.length = 0;
      try {
        const sending = fetch("/api/transcribe", { method: "POST", body: fd });
        fd = null;
        const res = await sending;
        const j = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
        if (!res.ok) return done("", j.error ?? "We couldn't turn that into text. Please type instead.");
        done(j.text ?? "");
      } catch { done("", "We couldn't reach Mafoh. Check your connection, or type instead."); }
    };
    media.current = m;
    m.start();
    setState("listening");
    startTimer(() => { if (m.state !== "inactive") m.stop(); });
  };

  const start = () => {
    setMsg(""); setLive(""); cancelled.current = false;
    const SR = speechRec();
    if (SR) { try { startBrowser(SR); return; } catch { /* fall back to recording */ } }
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) { setMsg("This browser can't record voice notes. Please type instead."); return; }
    startRecorder();
  };
  const stop = () => {
    if (rec.current) rec.current.stop();
    else if (media.current && media.current.state !== "inactive") media.current.stop();
  };

  return (
    <div className="vn">
      {state === "listening" ? (
        <button type="button" className="btn btn-primary btn-sm vn-on" onClick={stop}>
          <span className="vn-dot" aria-hidden="true" /> Stop and use it · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
        </button>
      ) : (
        <button type="button" className="btn btn-secondary btn-sm" onClick={start} disabled={state === "working"}>
          <Icon name="mic" /> {state === "working" ? "Turning it into text..." : label}
        </button>
      )}
      {state === "listening" && <p className="soft small vn-live" aria-live="polite">{live || "Listening... speak now."}</p>}
      <p className="soft small" role="status">{msg}</p>
    </div>
  );
}
