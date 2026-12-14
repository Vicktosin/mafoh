/**
 * packages/ai public API (server only). The only place that talks to AI providers.
 *   ai.call({ purpose, request, userId, runId, agentKind, stepSeq })
 */
import { and, eq, gte, sum } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { getSetting } from "@mafoh/admin/settings";
import { callAi, type AiSettings, type CallInput, type GatewayDeps, type TierConfig } from "./gateway";
import { practiceProvider } from "./providers/practice";
import { anthropicProvider, setAnthropicKeySource } from "./providers/anthropic";
import { cachedKey, refreshKeys } from "@mafoh/admin/keys";
import { hasPool, hasPoolCached, poolChat, poolEntries } from "./pool-server";
import type { Provider } from "./types";

/** The admin key pool as one provider: tiers name it "pool:auto" and every call rotates across the text keys. */
const poolProvider: Provider = { id: "pool", available: () => hasPoolCached("text"), call: (_model, req) => poolChat(req) };

setAnthropicKeySource(() => cachedKey("anthropic"));
import type { Tier } from "./types";

export * from "./types";
export { router } from "./gateway";
export type { PracticeFn } from "./providers/practice";

const startOfDay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

export const dbDeps: GatewayDeps = {
  providers: { practice: practiceProvider, anthropic: anthropicProvider, pool: poolProvider },
  async settings(): Promise<AiSettings> {
    await refreshKeys();
    await poolEntries();
    return {
      tiers: await getSetting<Record<Tier, TierConfig>>("ai.tiers"),
      prices: await getSetting<AiSettings["prices"]>("ai.prices"),
      userDailyCapKobo: await getSetting<number>("ai.user_daily_cap_kobo"),
      globalDailyCapKobo: await getSetting<number>("ai.daily_spend_cap_kobo"),
      timeoutMs: await getSetting<number>("ai.timeout_ms"),
    };
  },
  async record(r) {
    // The pool records each call itself, with the key that answered.
    if (r.provider === "pool") return;
    const db = await getDb();
    await db.insert(schema.aiCalls).values({ ...r, cached: false });
  },
  async spentToday(userId) {
    const db = await getDb();
    const since = startOfDay();
    const [g] = await db.select({ s: sum(schema.aiCalls.costKobo) }).from(schema.aiCalls).where(gte(schema.aiCalls.createdAt, since));
    const [u] = userId ? await db.select({ s: sum(schema.aiCalls.costKobo) }).from(schema.aiCalls).where(and(eq(schema.aiCalls.userId, userId), gte(schema.aiCalls.createdAt, since))) : [{ s: "0" }];
    return { global: Number(g?.s ?? 0), user: Number(u?.s ?? 0) };
  },
};

export const ai = {
  call: (input: CallInput, deps: GatewayDeps = dbDeps) => callAi(deps, input),
};

/** True when any real provider has a key, so live mode is possible at all. */
export const liveCapable = async () => { await refreshKeys(); return anthropicProvider.available() || (await hasPool("text")); };
