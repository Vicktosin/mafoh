/**
 * The AI gateway: ai.call() for every module (spec 14.6, scope correction item 1).
 * - tier from router(purpose); main and backup model per tier from settings
 * - retry once, then the backup model in the same tier
 * - every attempt recorded (tokens, cost in kobo, tier, model, run, step, latency)
 * - per-user and global daily spending caps, checked before any paid call; a cap throws AiCapError so the
 *   harness falls back to scripted mode with a clear reason
 * Dependencies are injected so the gateway is unit-testable without a database.
 */
import { AiCapError, AiUnavailableError, parseModel, type AiRequest, type CallResult, type Provider, type Purpose, type Tier } from "./types";

export interface TierConfig { main: string; backup: string }
export interface AiSettings {
  tiers: Record<Tier, TierConfig>;
  /** Kobo per million tokens, keyed "provider:model". Paid models without a price are refused. */
  prices: Record<string, { in: number; out: number }>;
  userDailyCapKobo: number;
  globalDailyCapKobo: number;
  timeoutMs: number;
}

export interface CallRecord {
  userId?: string | null; runId?: string | null; agentKind?: string | null; stepSeq?: number | null;
  purpose: Purpose; tier: Tier; provider: string; model: string;
  tokensIn: number; tokensOut: number; costKobo: number; latencyMs: number; ok: boolean; error?: string | null;
}

export interface GatewayDeps {
  settings(): Promise<AiSettings>;
  providers: Record<string, Provider>;
  record(r: CallRecord): Promise<void>;
  /** Kobo spent today by this user, and by everyone. */
  spentToday(userId: string | null | undefined): Promise<{ user: number; global: number }>;
}

/** Router: which tier each purpose uses. More tiers are a settings change plus one line here (LATER.md). */
export function router(purpose: Purpose): Tier {
  return purpose === "agent" ? "strong" : "fast";
}

export interface CallInput {
  purpose: Purpose;
  request: AiRequest;
  userId?: string | null;
  runId?: string | null;
  agentKind?: string | null;
  stepSeq?: number | null;
  /** Scripted mode: use only the built-in practice model, whatever the tier settings say. */
  practiceOnly?: boolean;
}

export function priceOf(settings: AiSettings, ref: string, inTok: number, outTok: number) {
  const { provider } = parseModel(ref);
  if (provider === "practice" || provider === "pool") return 0;
  const p = settings.prices[ref];
  return p ? Math.ceil((inTok * p.in + outTok * p.out) / 1_000_000) : null;
}

export async function callAi(deps: GatewayDeps, input: CallInput): Promise<CallResult> {
  const settings = await deps.settings();
  const tier = router(input.purpose);
  const cfg = settings.tiers[tier];
  const attempts = input.practiceOnly ? ["practice:rules-v1"] : [cfg.main, cfg.main, cfg.backup];
  const paid = attempts.some((m) => parseModel(m).provider !== "practice");
  if (paid) {
    const spent = await deps.spentToday(input.userId);
    if (spent.global >= settings.globalDailyCapKobo) throw new AiCapError("global_daily", "Mafoh has reached today's AI limit, so this run uses practice mode.");
    if (input.userId && spent.user >= settings.userDailyCapKobo) throw new AiCapError("user_daily", "You have reached today's AI limit, so this run uses practice mode.");
  }
  let lastErr: unknown = null;
  for (const ref of attempts) {
    const { provider: pid, model } = parseModel(ref);
    const provider = deps.providers[pid];
    if (!provider || !provider.available()) { lastErr = new Error(`provider ${pid} unavailable`); continue; }
    if (pid !== "practice" && pid !== "pool" && !settings.prices[ref]) { lastErr = new AiCapError("no_price", `No price is set for ${ref}.`); continue; }
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), settings.timeoutMs);
    const t0 = Date.now();
    try {
      const res = await provider.call(model, input.request, ctl.signal);
      const ms = Date.now() - t0;
      const costKobo = priceOf(settings, ref, res.usage.inputTokens, res.usage.outputTokens) ?? 0;
      await deps.record({ ...ctxOf(input), purpose: input.purpose, tier, provider: pid, model, tokensIn: res.usage.inputTokens, tokensOut: res.usage.outputTokens, costKobo, latencyMs: ms, ok: true });
      return { ...res, tier, model: ref, costKobo, ms };
    } catch (e) {
      lastErr = e;
      await deps.record({ ...ctxOf(input), purpose: input.purpose, tier, provider: pid, model, tokensIn: 0, tokensOut: 0, costKobo: 0, latencyMs: Date.now() - t0, ok: false, error: ctl.signal.aborted ? "timeout" : String((e as Error)?.message ?? e).slice(0, 200) });
    } finally {
      clearTimeout(timer);
    }
  }
  if (lastErr instanceof AiCapError) throw lastErr;
  throw new AiUnavailableError(`No model in the ${tier} tier answered.`);
}

const ctxOf = (i: CallInput) => ({ userId: i.userId ?? null, runId: i.runId ?? null, agentKind: i.agentKind ?? null, stepSeq: i.stepSeq ?? null });
