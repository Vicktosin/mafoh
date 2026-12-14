/**
 * The AI key pool. Admin drops in API keys from any provider; every AI call is spread across them:
 *  - least recently used key first, so load is shared and no single key is stressed;
 *  - a key that is rate limited (429) rests with a growing cool-down; a refused key (401/403) rests for an hour;
 *    server errors and timeouts rest briefly; the call moves on to the next key (up to 4 tries);
 *  - an optional daily call cap per key.
 * Three kinds of work: text (chat), image and speech (transcription). Cloudflare keys are never used for speech
 * (founder's rule: Cloudflare is for smart work only). Voice audio passes through once and is never kept.
 * This file has no database code: keys are supplied by pool-server.ts, so the rotation is unit-testable.
 */
import { toAnthropicBody, fromAnthropic } from "./providers/anthropic";
import type { AiRequest, AiResponse, Part } from "./types";

export type PoolKind = "text" | "image" | "speech";
export type Format = "openai" | "anthropic" | "cloudflare";

export interface Preset { name: string; baseUrl: string; model: string; imageModel?: string; speechModel?: string; kinds: PoolKind[]; format: Format; note: string; needsAccount?: boolean }

/** Suggested settings per provider. Every field stays editable in admin, because providers rename models often. */
export const PRESETS: Record<string, Preset> = {
  zai: { name: "Z.AI (GLM)", baseUrl: "https://api.z.ai/api/paas/v4", model: "glm-4.5-flash", kinds: ["text"], format: "openai", note: "GLM models. Flash models are free." },
  deepseek: { name: "DeepSeek", baseUrl: "https://api.deepseek.com", model: "deepseek-chat", kinds: ["text"], format: "openai", note: "Low-cost text model." },
  qwen: { name: "Qwen (Alibaba Cloud)", baseUrl: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1", model: "qwen-plus", kinds: ["text"], format: "openai", note: "International Model Studio endpoint." },
  moonshot: { name: "Kimi (Moonshot)", baseUrl: "https://api.moonshot.ai/v1", model: "kimi-k2-0905-preview", kinds: ["text"], format: "openai", note: "Kimi models." },
  minimax: { name: "MiniMax", baseUrl: "https://api.minimax.io/v1", model: "MiniMax-M2", kinds: ["text"], format: "openai", note: "MiniMax models." },
  groq: { name: "Groq", baseUrl: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b", speechModel: "whisper-large-v3-turbo", kinds: ["text", "speech"], format: "openai", note: "Very fast. Free plan has daily limits. Good for voice notes." },
  gemini: { name: "Google Gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-3.5-flash-lite", kinds: ["text"], format: "openai", note: "Free tier data may be used by Google to improve its products: no customer data." },
  openrouter: { name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "deepseek/deepseek-chat-v3-0324:free", kinds: ["text"], format: "openai", note: "Many models behind one key. :free models have daily limits." },
  mistral: { name: "Mistral", baseUrl: "https://api.mistral.ai/v1", model: "mistral-small-latest", kinds: ["text"], format: "openai", note: "Mistral models." },
  openai: { name: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4.1-mini", imageModel: "gpt-image-1", speechModel: "whisper-1", kinds: ["text"], format: "openai", note: "Paid." },
  anthropic: { name: "Anthropic (Claude)", baseUrl: "https://api.anthropic.com/v1", model: "claude-sonnet-5-5", kinds: ["text"], format: "anthropic", note: "Claude models. Paid." },
  cloudflare: { name: "Cloudflare Workers AI", baseUrl: "https://api.cloudflare.com/client/v4/accounts/{account}/ai", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", imageModel: "@cf/black-forest-labs/flux-1-schnell", kinds: ["text", "image"], format: "cloudflare", note: "Images and smart work. Never used for voice notes.", needsAccount: true },
  custom: { name: "Other (OpenAI-compatible)", baseUrl: "https://", model: "", kinds: ["text"], format: "openai", note: "Any provider with an OpenAI-compatible API." },
};

export interface PoolEntry {
  id: string;
  provider: string;
  label: string;
  key: string;
  baseUrl: string;
  accountId?: string;
  model: string;
  imageModel?: string;
  speechModel?: string;
  kinds: PoolKind[];
  enabled: boolean;
  /** Most calls a day for this key; 0 means no cap. */
  dailyCap: number;
}

export const formatOf = (e: PoolEntry): Format => PRESETS[e.provider]?.format ?? "openai";
const baseOf = (e: PoolEntry) => e.baseUrl.replace(/\/+$/, "").replace("{account}", encodeURIComponent(e.accountId ?? ""));

/* ---------------- rotation state (per server instance) ---------------- */
interface KeyState { lastUsed: number; coolUntil: number; fails: number; day: string; calls: number; errors: number; lastError: string | null; lastOk: number }
const state = new Map<string, KeyState>();
const today = () => new Date().toISOString().slice(0, 10);
export function stateOf(id: string): KeyState {
  let s = state.get(id);
  const d = today();
  if (!s) { s = { lastUsed: 0, coolUntil: 0, fails: 0, day: d, calls: 0, errors: 0, lastError: null, lastOk: 0 }; state.set(id, s); }
  if (s.day !== d) { s.day = d; s.calls = 0; s.errors = 0; }
  return s;
}
export const resetPoolState = () => state.clear();

/** Usable keys for a kind of work, least recently used first. */
export function pickOrder(entries: PoolEntry[], kind: PoolKind, now = Date.now()): PoolEntry[] {
  return entries
    .filter((e) => e.enabled && e.key && e.kinds.includes(kind) && !(kind === "speech" && e.provider === "cloudflare"))
    .filter((e) => { const s = stateOf(e.id); return s.coolUntil <= now && (!e.dailyCap || s.calls < e.dailyCap); })
    .sort((a, b) => stateOf(a.id).lastUsed - stateOf(b.id).lastUsed);
}

export class PoolHttpError extends Error { constructor(public status: number, message: string) { super(message); } }

export function noteOk(id: string, now = Date.now()) {
  const s = stateOf(id);
  s.lastUsed = now; s.lastOk = now; s.fails = 0; s.calls++;
}
export function noteFail(id: string, err: unknown, now = Date.now()) {
  const s = stateOf(id);
  s.lastUsed = now; s.fails++; s.calls++; s.errors++;
  const status = err instanceof PoolHttpError ? err.status : 0;
  const rest = status === 429 ? Math.min(15 * 60_000, 30_000 * 2 ** (s.fails - 1))
    : status === 401 || status === 403 ? 60 * 60_000
    : status === 400 || status === 404 || status === 422 ? 10 * 60_000
    : Math.min(5 * 60_000, 20_000 * 2 ** (s.fails - 1));
  s.coolUntil = now + rest;
  s.lastError = status === 429 ? "Rate limited: resting" : status === 401 || status === 403 ? "Key refused: check it" : status === 404 ? "Model or address not found" : status ? `Error ${status}` : String((err as Error)?.message ?? err).slice(0, 120);
}

export interface Recorder { (r: { entry: PoolEntry; kind: PoolKind; purpose: string; ok: boolean; ms: number; tokensIn?: number; tokensOut?: number; error?: string | null }): Promise<void> | void }

/** Runs `fn` on the pool's keys in rotation until one succeeds. */
export async function withPool<T>(entries: PoolEntry[], kind: PoolKind, purpose: string, fn: (e: PoolEntry, signal: AbortSignal) => Promise<T>, opts: { timeoutMs?: number; record?: Recorder; tries?: number } = {}): Promise<T> {
  const order = pickOrder(entries, kind).slice(0, opts.tries ?? 4);
  if (!order.length) throw new PoolEmptyError(kind);
  let last: unknown = null;
  for (const e of order) {
    const ctl = new AbortController(), t0 = Date.now();
    const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 30_000);
    stateOf(e.id).lastUsed = Date.now();
    try {
      const r = await fn(e, ctl.signal);
      noteOk(e.id);
      const u = (r as { usage?: { inputTokens: number; outputTokens: number } }).usage;
      await opts.record?.({ entry: e, kind, purpose, ok: true, ms: Date.now() - t0, tokensIn: u?.inputTokens, tokensOut: u?.outputTokens });
      return r;
    } catch (err) {
      last = ctl.signal.aborted ? new Error("timeout") : err;
      noteFail(e.id, last);
      await opts.record?.({ entry: e, kind, purpose, ok: false, ms: Date.now() - t0, error: stateOf(e.id).lastError });
    } finally { clearTimeout(timer); }
  }
  throw last instanceof Error ? last : new Error("Every AI key failed");
}

export class PoolEmptyError extends Error { constructor(public kind: PoolKind) { super(`No ${kind} AI key is available`); } }

/* ---------------- request formats ---------------- */
interface OAMsg { role: string; content: string | null; tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[]; tool_call_id?: string }

export function toOpenAiBody(model: string, req: AiRequest, json?: boolean) {
  const messages: OAMsg[] = [{ role: "system", content: req.system }];
  for (const m of req.messages) {
    const text = m.content.filter((p): p is Extract<Part, { type: "text" }> => p.type === "text").map((p) => p.text).join("\n");
    const calls = m.content.filter((p): p is Extract<Part, { type: "tool_call" }> => p.type === "tool_call");
    const results = m.content.filter((p): p is Extract<Part, { type: "tool_result" }> => p.type === "tool_result");
    results.forEach((r) => messages.push({ role: "tool", tool_call_id: r.id, content: r.content }));
    if (text || calls.length) messages.push({ role: m.role, content: text || null, ...(calls.length ? { tool_calls: calls.map((c) => ({ id: c.id, type: "function" as const, function: { name: c.name, arguments: JSON.stringify(c.input ?? {}) } })) } : {}) });
  }
  return {
    model, messages, max_tokens: req.maxTokens,
    ...(req.temperature != null ? { temperature: req.temperature } : {}),
    ...(req.tools?.length ? { tools: req.tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.inputSchema } })) } : {}),
    ...(json ? { response_format: { type: "json_object" } } : {}),
  };
}

interface OAChoice { message: { content?: string | null; tool_calls?: { id: string; function: { name: string; arguments: string } }[] }; finish_reason?: string }
export function fromOpenAi(j: { choices?: OAChoice[]; usage?: { prompt_tokens?: number; completion_tokens?: number } }): AiResponse {
  const c = j.choices?.[0];
  if (!c) throw new Error("No answer in the response");
  const content: Part[] = [];
  if (c.message.content) content.push({ type: "text", text: c.message.content });
  for (const t of c.message.tool_calls ?? []) {
    let input: unknown = {};
    try { input = JSON.parse(t.function.arguments || "{}"); } catch { input = {}; }
    content.push({ type: "tool_call", id: t.id, name: t.function.name, input });
  }
  const stop = c.finish_reason === "tool_calls" || (c.message.tool_calls?.length ?? 0) > 0 ? "tool_use" : c.finish_reason === "length" ? "max_tokens" : "end";
  return { content, stop, usage: { inputTokens: j.usage?.prompt_tokens ?? 0, outputTokens: j.usage?.completion_tokens ?? 0 } };
}

async function post(url: string, headers: Record<string, string>, body: unknown, signal: AbortSignal) {
  const res = await fetch(url, { method: "POST", signal, headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
  if (!res.ok) throw new PoolHttpError(res.status, `${res.status}`);
  return res;
}

/** One chat call on one key. */
export async function chatOn(e: PoolEntry, req: AiRequest, signal: AbortSignal, json?: boolean): Promise<AiResponse> {
  const f = formatOf(e);
  if (f === "anthropic") {
    const res = await post(`${baseOf(e)}/messages`, { "x-api-key": e.key, "anthropic-version": "2023-06-01" }, toAnthropicBody(e.model, req), signal);
    return fromAnthropic(await res.json());
  }
  const url = f === "cloudflare" ? `${baseOf(e)}/v1/chat/completions` : `${baseOf(e)}/chat/completions`;
  const res = await post(url, { authorization: `Bearer ${e.key}` }, toOpenAiBody(e.model, req, json), signal);
  return fromOpenAi(await res.json());
}

/** One image on one key: JPEG or PNG bytes. */
export async function imageOn(e: PoolEntry, prompt: string, signal: AbortSignal): Promise<{ bytes: Uint8Array; type: string }> {
  const model = e.imageModel || PRESETS[e.provider]?.imageModel;
  if (!model) throw new PoolHttpError(400, "no image model");
  if (formatOf(e) === "cloudflare") {
    const res = await post(`${baseOf(e)}/run/${model}`, { authorization: `Bearer ${e.key}` }, { prompt, steps: 4 }, signal);
    const j = (await res.json()) as { result?: { image?: string } };
    if (!j.result?.image) throw new Error("No image returned");
    return { bytes: Uint8Array.from(Buffer.from(j.result.image, "base64")), type: "image/jpeg" };
  }
  const res = await post(`${baseOf(e)}/images/generations`, { authorization: `Bearer ${e.key}` }, { model, prompt, size: "1024x1024", n: 1, response_format: "b64_json" }, signal);
  const j = (await res.json()) as { data?: { b64_json?: string; url?: string }[] };
  const d = j.data?.[0];
  if (d?.b64_json) return { bytes: Uint8Array.from(Buffer.from(d.b64_json, "base64")), type: "image/png" };
  if (d?.url) { const r = await fetch(d.url, { signal }); return { bytes: new Uint8Array(await r.arrayBuffer()), type: r.headers.get("content-type") ?? "image/png" }; }
  throw new Error("No image returned");
}

/** One transcription on one key. The audio is only forwarded; nothing is kept. */
export async function speechOn(e: PoolEntry, audio: Blob, name: string, signal: AbortSignal): Promise<{ text: string }> {
  if (e.provider === "cloudflare") throw new PoolHttpError(400, "Cloudflare is not used for voice notes");
  const model = e.speechModel || PRESETS[e.provider]?.speechModel;
  if (!model) throw new PoolHttpError(400, "no speech model");
  const fd = new FormData();
  fd.append("file", audio, name);
  fd.append("model", model);
  fd.append("response_format", "json");
  const res = await fetch(`${baseOf(e)}/audio/transcriptions`, { method: "POST", signal, headers: { authorization: `Bearer ${e.key}` }, body: fd });
  if (!res.ok) throw new PoolHttpError(res.status, `${res.status}`);
  const j = (await res.json()) as { text?: string };
  return { text: (j.text ?? "").trim() };
}
