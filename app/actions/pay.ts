"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { getSession } from "@mafoh/identity/session";
import { initPayment, verifyPayment, hasBusinessPlan, testMode, getPrice, paidParts, paymentOwner, referralDiscountKobo, priceIn, defaultCurrency } from "@mafoh/billing/server";
import type { Currency } from "@mafoh/shared/format";
import { localCurrencyForCountry } from "@mafoh/shared/countries";
import { FX_ATTRIBUTION, usdRateFor } from "@mafoh/billing/fx";
import { localCurrencyOf } from "@mafoh/billing/server";

/** The visitor's country from the host (Vercel or Cloudflare), if it provides one. */
async function ipCountry() {
  const h = await headers();
  const c = h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry");
  return c && c !== "XX" && c !== "T1" ? c : null;
}

/** Before sign-in: guess from the visitor's country, else naira. */
async function guessCurrency(): Promise<Currency> {
  const c = await ipCountry();
  return c && c !== "NG" ? "USD" : "NGN";
}

export async function payInfoAction() {
  const s = await getSession();
  const [full, inst] = await Promise.all([getPrice("biz"), getPrice("biz_inst")]);
  const instDone = s ? (await paidParts(s.uid, "biz_inst")).length : 0;
  const plan = async (currency: Currency) => {
    const f = priceIn(full, currency), i = priceIn(inst, currency);
    if (!f) return null;
    return { full: f.amount, list: f.list ?? f.amount, inst: i?.amount ?? null, discount: s ? await referralDiscountKobo(s.uid, f.amount, currency) : 0 };
  };
  const [NGN, USD] = await Promise.all([plan("NGN"), plan("USD")]);
  const preferred = s ? await defaultCurrency(s.uid) : await guessCurrency();
  // Local-currency estimate next to dollar prices (display only; the charge is in dollars).
  const local = s ? await localCurrencyOf(s.uid) : localCurrencyForCountry(await ipCountry());
  const rate = USD ? await usdRateFor(local) : null;
  return {
    loggedIn: !!s, paid: s ? await hasBusinessPlan(s.uid) : false, test: testMode(),
    instParts: inst?.parts ?? 3, instDone,
    // Dollar prices show only once admin has set them; until then everyone pays in naira.
    currency: (preferred === "USD" && USD ? "USD" : "NGN") as Currency,
    prices: { NGN: NGN ?? { full: 4_500_000, list: 5_000_000, inst: 1_500_000, discount: 0 }, USD },
    fx: rate && local ? { currency: local, rate, credit: FX_ATTRIBUTION } : null,
  };
}

export async function startPaymentAction(plan: unknown, currency: unknown = "NGN") {
  const p = z.enum(["full", "inst"]).safeParse(plan), c = z.enum(["NGN", "USD"]).safeParse(currency);
  if (!p.success || !c.success) return { error: "Choose a plan." };
  const s = await getSession();
  if (!s) return { error: "Please sign up first." };
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  try {
    const r = await initPayment(s.uid, null, p.data === "full" ? "biz" : "biz_inst", `${origin}/pay/callback`, c.data);
    return { reference: r.reference, amountKobo: r.amountKobo, currency: r.currency, url: r.authorizationUrl, test: r.test };
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    if (m === "All instalments are paid") return { error: "All instalments are paid." };
    if (m === "Not sold in this currency") return { error: "This plan is not available in that currency. Choose the other currency." };
    return { error: "We could not start the payment. Check your connection and try again." };
  }
}

/** Test mode only: the prototype's dialog decides the outcome. Live mode verifies with Paystack. */
export async function confirmPaymentAction(reference: unknown, simulate: unknown) {
  const r = z.string().max(80).safeParse(reference), sim = z.enum(["success", "failed"]).optional().safeParse(simulate ?? undefined);
  if (!r.success || !sim.success) return { ok: false, reason: "invalid" };
  const s = await getSession();
  if (!s) return { ok: false, reason: "signed_out" };
  if ((await paymentOwner(r.data)) !== s.uid) return { ok: false, reason: "not_yours" };
  const out = await verifyPayment(r.data, testMode() ? sim.data : undefined);
  return out.ok ? { ok: true } : { ok: false, reason: out.reason };
}
