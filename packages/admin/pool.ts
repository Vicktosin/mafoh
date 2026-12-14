/**
 * Admin: the AI key pool (super admin only). Keys are encrypted at rest; admin pages only ever see the last 4
 * characters. Every change is audited without the key itself.
 */
import { randomUUID } from "node:crypto";
import { and, eq, gte, like, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@mafoh/db/client";
import { AdminError, type Actor } from "./auth";
import { audit } from "./api";
import { decrypt, encrypt } from "./crypto";
import { chatOn, PRESETS, stateOf, type PoolEntry } from "@mafoh/ai/pool";
import { forgetPoolCache, poolEntries } from "@mafoh/ai/pool-server";

const only = (a: Actor) => { if (a.role !== "super_admin") throw new AdminError(403, "Only a super admin can manage AI keys."); };

const Kinds = z.array(z.enum(["text", "image", "speech"])).min(1, "Pick at least one job for this key.");
const Input = z.object({
  provider: z.string().refine((p) => p in PRESETS, "Pick a provider."),
  label: z.string().trim().min(1, "Give the key a name.").max(40),
  key: z.string().trim().min(8, "Paste the API key.").max(600),
  baseUrl: z.string().trim().url("The address must start with https://").max(300),
  accountId: z.string().trim().max(80).optional(),
  model: z.string().trim().max(120),
  imageModel: z.string().trim().max(120).optional(),
  speechModel: z.string().trim().max(120).optional(),
  kinds: Kinds,
  dailyCap: z.number().int().min(0).max(1_000_000).default(0),
}).refine((x) => !(x.provider === "cloudflare" && x.kinds.includes("speech")), { message: "Cloudflare keys are not used for voice notes." })
  .refine((x) => !x.kinds.includes("text") || !!x.model, { message: "Add the text model name." })
  .refine((x) => !(x.provider === "cloudflare") || !!x.accountId, { message: "Cloudflare needs your account ID." });

const Update = z.object({ enabled: z.boolean().optional(), kinds: Kinds.optional(), model: z.string().trim().max(120).optional(), imageModel: z.string().trim().max(120).optional(), speechModel: z.string().trim().max(120).optional(), dailyCap: z.number().int().min(0).max(1_000_000).optional(), label: z.string().trim().min(1).max(40).optional() });

async function load(id: string) {
  const db = await getDb();
  const [r] = await db.select().from(schema.apiConnections).where(eq(schema.apiConnections.key, `pool:${id}`));
  if (!r) throw new AdminError(403, "That key no longer exists.");
  return JSON.parse(decrypt(r.valueEnc)) as Omit<PoolEntry, "id">;
}
async function save(id: string, e: Omit<PoolEntry, "id">) {
  const db = await getDb();
  const v = encrypt(JSON.stringify(e));
  await db.insert(schema.apiConnections).values({ key: `pool:${id}`, valueEnc: v }).onConflictDoUpdate({ target: schema.apiConnections.key, set: { valueEnc: v, updatedAt: new Date() } });
  forgetPoolCache();
}
const pub = (id: string, e: Omit<PoolEntry, "key" | "id">, last4: string, fromEnv = false) => ({ ...e, id, last4, fromEnv });

/** Every key with its health: calls and errors today (from ai_calls) and its rest state on this server. */
export async function listPool(a: Actor) {
  only(a);
  const db = await getDb();
  const rows = await db.select().from(schema.apiConnections).where(like(schema.apiConnections.key, "pool:%"));
  const since = new Date(); since.setHours(0, 0, 0, 0);
  const stats = await db.select({ provider: schema.aiCalls.provider, n: sql<number>`count(*)::int`, bad: sql<number>`sum(case when ${schema.aiCalls.ok} then 0 else 1 end)::int`, ms: sql<number>`avg(${schema.aiCalls.latencyMs})::int` })
    .from(schema.aiCalls).where(and(like(schema.aiCalls.provider, "pool:%"), gte(schema.aiCalls.createdAt, since))).groupBy(schema.aiCalls.provider);
  const stored = rows.map((r) => {
    try { const e = JSON.parse(decrypt(r.valueEnc)) as Omit<PoolEntry, "id">; const { key, ...rest } = e; return pub(r.key.slice(5), rest, key.slice(-4)); }
    catch { return null; }
  }).filter((x): x is NonNullable<typeof x> => !!x);
  const env = (await poolEntries()).filter((e) => e.id.startsWith("env-")).map(({ key, id, ...rest }) => pub(id, rest, key.slice(-4), true));
  return [...stored, ...env].map((e) => {
    const s = stateOf(e.id), st = stats.find((x) => x.provider === `pool:${e.id}`);
    return { ...e, today: st?.n ?? 0, errorsToday: st?.bad ?? 0, avgMs: st?.ms ?? 0, restingUntil: s.coolUntil > Date.now() ? s.coolUntil : null, lastError: s.lastError };
  });
}

export async function addPoolKey(a: Actor, raw: unknown) {
  only(a);
  const d = Input.parse(raw);
  const id = randomUUID().slice(0, 8);
  await save(id, { ...d, enabled: true });
  await audit(a, "ai_key_add", `pool:${id}`, null, { provider: d.provider, label: d.label, kinds: d.kinds, last4: d.key.slice(-4) });
  return { id };
}

export async function updatePoolKey(a: Actor, id: string, raw: unknown) {
  only(a);
  const d = Update.parse(raw);
  const cur = await load(id);
  if (cur.provider === "cloudflare" && d.kinds?.includes("speech")) throw new AdminError(403, "Cloudflare keys are not used for voice notes.");
  const next = { ...cur, ...Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) };
  await save(id, next);
  const { key: _k, ...before } = cur; void _k;
  await audit(a, "ai_key_update", `pool:${id}`, before, d);
}

export async function deletePoolKey(a: Actor, id: string) {
  only(a);
  const cur = await load(id);
  const db = await getDb();
  await db.delete(schema.apiConnections).where(eq(schema.apiConnections.key, `pool:${id}`));
  forgetPoolCache();
  await audit(a, "ai_key_delete", `pool:${id}`, { provider: cur.provider, label: cur.label, last4: cur.key.slice(-4) }, null);
}

/** Sends one tiny text request on this key (text keys) to prove it works. Nothing personal is sent. */
export async function testPoolKey(a: Actor, id: string) {
  only(a);
  const e = id.startsWith("env-") ? (await poolEntries()).find((x) => x.id === id) : { ...(await load(id)), id };
  if (!e) throw new AdminError(403, "That key no longer exists.");
  if (!e.kinds.includes("text")) return { ok: true, note: "Image and voice keys are checked on their first real use." };
  const ctl = new AbortController(), t0 = Date.now();
  const timer = setTimeout(() => ctl.abort(), 20_000);
  try {
    const r = await chatOn(e, { system: "Reply with the single word: ready", messages: [{ role: "user", content: [{ type: "text", text: "Are you ready?" }] }], maxTokens: 10, temperature: 0 }, ctl.signal);
    const said = r.content.find((p) => p.type === "text");
    return { ok: true, note: `Works. Answered in ${((Date.now() - t0) / 1000).toFixed(1)} s${said && said.type === "text" ? `: "${said.text.trim().slice(0, 40)}"` : ""}.` };
  } catch (err) {
    const m = String((err as Error)?.message ?? err);
    return { ok: false, note: ctl.signal.aborted ? "No answer in 20 seconds." : m === "401" || m === "403" ? "The provider refused this key." : m === "404" ? "Model name or address not found. Check both." : m === "429" ? "Rate limited right now. The key itself is fine." : `Failed: ${m.slice(0, 80)}` };
  } finally { clearTimeout(timer); }
}
