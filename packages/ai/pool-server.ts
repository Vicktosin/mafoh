/**
 * Server side of the AI key pool: keys live encrypted in api_connections (rows "pool:<id>"), set in admin.
 * Keys in environment variables join the pool too, so nothing breaks before admin adds any:
 * CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_AI_TOKEN (text and images), GROQ_API_KEY (text and voice), ANTHROPIC_API_KEY (text).
 * Every call is recorded in ai_calls with provider "pool:<label>" (no prompts, no audio, no answers).
 */
import { like } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { decrypt } from "@mafoh/admin/crypto";
import { chatOn, imageOn, PRESETS, speechOn, withPool, type PoolEntry, type PoolKind, type Recorder } from "./pool";
import { textOf, type AiRequest, type AiResponse } from "./types";

const cache: { at: number; entries: PoolEntry[] } = { at: 0, entries: [] };
export const forgetPoolCache = () => { cache.at = 0; };

function envEntries(): PoolEntry[] {
  const out: PoolEntry[] = [];
  const e = process.env;
  if (e.CLOUDFLARE_ACCOUNT_ID && e.CLOUDFLARE_AI_TOKEN) out.push({ id: "env-cloudflare", provider: "cloudflare", label: "Cloudflare (environment)", key: e.CLOUDFLARE_AI_TOKEN, accountId: e.CLOUDFLARE_ACCOUNT_ID, baseUrl: PRESETS.cloudflare.baseUrl, model: PRESETS.cloudflare.model, imageModel: PRESETS.cloudflare.imageModel, kinds: ["text", "image"], enabled: true, dailyCap: 0 });
  if (e.GROQ_API_KEY) out.push({ id: "env-groq", provider: "groq", label: "Groq (environment)", key: e.GROQ_API_KEY, baseUrl: PRESETS.groq.baseUrl, model: PRESETS.groq.model, speechModel: PRESETS.groq.speechModel, kinds: ["text", "speech"], enabled: true, dailyCap: 0 });
  if (e.ANTHROPIC_API_KEY) out.push({ id: "env-anthropic", provider: "anthropic", label: "Anthropic (environment)", key: e.ANTHROPIC_API_KEY, baseUrl: PRESETS.anthropic.baseUrl, model: PRESETS.anthropic.model, kinds: ["text"], enabled: true, dailyCap: 0 });
  return out;
}

/** Every pool key, decrypted (server only, cached 30 s). */
export async function poolEntries(): Promise<PoolEntry[]> {
  if (Date.now() - cache.at < 30_000) return cache.entries;
  const stored: PoolEntry[] = [];
  try {
    const db = await getDb();
    const rows = await db.select().from(schema.apiConnections).where(like(schema.apiConnections.key, "pool:%"));
    for (const r of rows) {
      try { stored.push({ ...(JSON.parse(decrypt(r.valueEnc)) as Omit<PoolEntry, "id">), id: r.key.slice(5) }); } catch { /* unreadable row: skip */ }
    }
  } catch { return cache.entries; }
  cache.entries = [...stored, ...envEntries()];
  cache.at = Date.now();
  return cache.entries;
}

export const hasPool = async (kind: PoolKind) => (await poolEntries()).some((e) => e.enabled && e.kinds.includes(kind) && !(kind === "speech" && e.provider === "cloudflare"));
/** Synchronous check on the last loaded keys (for provider.available()). */
export const hasPoolCached = (kind: PoolKind) => cache.entries.some((e) => e.enabled && e.kinds.includes(kind));

const record: Recorder = async (r) => {
  try {
    const db = await getDb();
    const model = r.kind === "image" ? r.entry.imageModel ?? "" : r.kind === "speech" ? r.entry.speechModel ?? "" : r.entry.model;
    await db.insert(schema.aiCalls).values({ purpose: r.purpose, tier: r.kind, provider: `pool:${r.entry.id}`, model: model || "?", ok: r.ok, error: r.error ?? null, latencyMs: r.ms, tokensIn: r.tokensIn ?? 0, tokensOut: r.tokensOut ?? 0, costKobo: 0, cached: false });
  } catch { /* stats must never break a call */ }
};

/** A full chat request (tools included) on the next free text key. Used by the gateway as provider "pool". */
export async function poolChat(req: AiRequest, purpose = "agent", timeoutMs = 30_000): Promise<AiResponse> {
  return withPool(await poolEntries(), "text", purpose, (e, signal) => chatOn(e, req, signal), { record, timeoutMs });
}

/** A short text task: one system prompt, one user message, the answer as text (JSON when asked). */
export async function poolText(system: string, user: string, opts: { purpose: string; json?: boolean; maxTokens?: number; timeoutMs?: number }): Promise<string> {
  const req: AiRequest = { system, messages: [{ role: "user", content: [{ type: "text", text: user }] }], maxTokens: opts.maxTokens ?? 800, temperature: 0.2 };
  const r = await withPool(await poolEntries(), "text", opts.purpose, (e, signal) => chatOn(e, req, signal, opts.json), { record, timeoutMs: opts.timeoutMs ?? 25_000 });
  return textOf(r);
}

export async function poolImage(prompt: string, purpose = "image") {
  return withPool(await poolEntries(), "image", purpose, (e, signal) => imageOn(e, prompt, signal), { record, timeoutMs: 40_000, tries: 3 });
}

/** Transcribes one voice note. The audio is forwarded once and dropped; only the text comes back. */
export async function poolTranscribe(audio: Blob, name: string) {
  return withPool(await poolEntries(), "speech", "speech", (e, signal) => speechOn(e, audio, name, signal), { record, timeoutMs: 45_000, tries: 3 });
}

/** Finds the first {...} block in a model answer and parses it. */
export function parseJsonLoose(s: string): Record<string, unknown> | null {
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { const v = JSON.parse(s.slice(a, b + 1)); return v && typeof v === "object" && !Array.isArray(v) ? v : null; } catch { return null; }
}
