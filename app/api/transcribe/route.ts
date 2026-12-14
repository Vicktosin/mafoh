/**
 * POST /api/transcribe: a voice note in, its text out. Used only by browsers without built-in speech recognition.
 *
 * The audio is used once and discarded: it is read from the request, sent to the speech-to-text service, and dropped
 * when this request ends. It is never written to disk, the database, logs or any cache, and nothing about it is kept.
 *
 * Speech-to-text: the AI key pool (admin > AI keys), any key marked for voice, in rotation (Groq Whisper, OpenAI and
 * others). Cloudflare keys are never used for voice notes (founder: Cloudflare is for images and smart work only).
 * Without a voice key, these browsers are asked to type instead.
 */
import { hasPool, poolTranscribe } from "@mafoh/ai/pool-server";
const MAX_BYTES = 4 * 1024 * 1024; // about 90 seconds of compressed speech
const WINDOW_MS = 60_000, PER_WINDOW = 6;
const hits = new Map<string, number[]>(); // request times per IP, for a simple abuse limit (no audio, no text)

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > PER_WINDOW;
}

export async function POST(req: Request) {
  if (!(await hasPool("speech"))) return Response.json({ error: "Voice notes don't work in this browser yet. Please type instead, or open Mafoh in Chrome." }, { status: 503 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return Response.json({ error: "Too many voice notes at once. Wait a minute, or type instead." }, { status: 429 });

  let form: FormData;
  try { form = await req.formData(); } catch { return Response.json({ error: "We couldn't read that voice note. Try again." }, { status: 400 }); }
  const audio = form.get("audio");
  if (!(audio instanceof Blob) || !audio.size) return Response.json({ error: "We didn't get any sound. Try again." }, { status: 400 });
  if (audio.size > MAX_BYTES) return Response.json({ error: "That voice note is too long. Keep it under a minute and a half." }, { status: 413 });

  try {
    const j = await poolTranscribe(audio, audio instanceof File ? audio.name : "note.webm");
    return Response.json({ text: (j.text ?? "").trim().slice(0, 600) }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "We couldn't turn that into text. Please type instead." }, { status: 502 });
  }
}
