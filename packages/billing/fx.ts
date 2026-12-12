/**
 * Local-currency estimates for dollar prices. Display only: buyers outside Nigeria are always charged in US dollars
 * through Paystack, and their bank converts it. Rates come from ExchangeRate-API's free open endpoint (no key,
 * updated daily; its terms ask for a "Rates by Exchange Rate API" link wherever rates are shown).
 * Rates are cached in memory for 6 hours; if the service is down, the last good rates are used, or no estimate at all.
 */
const URL = "https://open.er-api.com/v6/latest/USD";
const TTL_MS = 6 * 60 * 60 * 1000;
export const FX_ATTRIBUTION = { text: "Rates by Exchange Rate API", href: "https://www.exchangerate-api.com" };

const g = globalThis as unknown as { __mafohFx?: { at: number; rates: Record<string, number> } };

export async function usdRates(): Promise<Record<string, number> | null> {
  const c = g.__mafohFx;
  if (c && Date.now() - c.at < TTL_MS) return c.rates;
  try {
    const res = await fetch(URL, { signal: AbortSignal.timeout(5000) });
    const j = (await res.json()) as { result?: string; rates?: Record<string, number> };
    if (j.result === "success" && j.rates) {
      g.__mafohFx = { at: Date.now(), rates: j.rates };
      return j.rates;
    }
  } catch { /* fall through to the last good rates */ }
  return c?.rates ?? null;
}

/** How many units of `currency` one US dollar buys, or null when there is no estimate to show (unknown, USD or NGN). */
export async function usdRateFor(currency: string | null): Promise<number | null> {
  if (!currency || currency === "USD" || currency === "NGN") return null;
  const r = (await usdRates())?.[currency];
  return typeof r === "number" && r > 0 ? r : null;
}
