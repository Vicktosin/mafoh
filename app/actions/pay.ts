"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { getSession } from "@mafoh/identity/session";
import { initPayment, verifyPayment, testMode, getPrice, paidParts, paymentOwner, referralDiscountKobo, priceIn, defaultCurrency, levelAccess, LEVEL_PRODUCTS, CAREER_LEVELS } from "@mafoh/billing/server";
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
  const [full, inst, careerP, careerI, ...lvl] = await Promise.all([getPrice("biz"), getPrice("biz_inst"), getPrice("career"), getPrice("career_inst"), ...LEVEL_PRODUCTS.map((p) => getPrice(p))]);
  const instDone = s ? (await paidParts(s.uid, "biz_inst")).length : 0;
  const careerInstDone = s ? (await paidParts(s.uid, "career_inst")).length : 0;
  const plan = async (currency: Currency) => {
    const f = priceIn(full, currency), i = priceIn(inst, currency);
    if (!f) return null;
    return { full: f.amount, list: f.list ?? f.amount, inst: i?.amount ?? null, discount: s ? await referralDiscountKobo(s.uid, f.amount, currency) : 0 };
  };
  const [NGN, USD] = await Promise.all([plan("NGN"), plan("USD")]);
  // The career bundle (Levels 1, 2 and career Level 3): pay once or in instalments. Single levels are never split.
  const careerPlan = async (c: Currency) => { const x = priceIn(careerP, c), i = priceIn(careerI, c); return x ? { full: x.amount, list: x.list ?? x.amount, inst: i?.amount ?? null, discount: s ? await referralDiscountKobo(s.uid, x.amount, c) : 0 } : null; };
  const career = { NGN: await careerPlan("NGN"), USD: await careerPlan("USD") };
  // One level on its own (single payment). A level with no dollar price is sold in naira only.
  const levels = Object.fromEntries(await Promise.all(LEVEL_PRODUCTS.map(async (code, i) => {
    const each = async (c: Currency) => { const x = priceIn(lvl[i], c); return x ? { full: x.amount, list: x.list ?? x.amount, inst: null, discount: s ? await referralDiscountKobo(s.uid, x.amount, c) : 0 } : null; };
    return [code, { NGN: await each("NGN"), USD: await each("USD") }] as const;
  }))) as Record<(typeof LEVEL_PRODUCTS)[number], { NGN: Awaited<ReturnType<typeof plan>>; USD: Awaited<ReturnType<typeof plan>> }>;
  const access = s ? await levelAccess(s.uid) : [];
  const preferred = s ? await defaultCurrency(s.uid) : await guessCurrency();
  // Local-currency estimate next to dollar prices (display only; the charge is in dollars).
  const local = s ? await localCurrencyOf(s.uid) : localCurrencyForCountry(await ipCountry());
  const rate = USD ? await usdRateFor(local) : null;
  return {
    loggedIn: !!s, paid: access === true, owned: access === true ? [...LEVEL_PRODUCTS] : access, test: testMode(), levels, career,
    careerDone: access === true || CAREER_LEVELS.every((c) => access.includes(c)),
    instParts: inst?.parts ?? 3, instDone, careerInstParts: careerI?.parts ?? 3, careerInstDone,
    // Dollar prices show only once admin has set them; until then everyone pays in naira.
    currency: (preferred === "USD" && USD ? "USD" : "NGN") as Currency,
    prices: { NGN: NGN ?? { full: 4_500_000, list: 5_000_000, inst: 1_500_000, discount: 0 }, USD },
    fx: rate && local ? { currency: local, rate, credit: FX_ATTRIBUTION } : null,
  };
}

export async function startPaymentAction(plan: unknown, currency: unknown = "NGN") {
  const p = z.enum(["full", "inst", "career", "career_inst", ...LEVEL_PRODUCTS]).safeParse(plan), c = z.enum(["NGN", "USD"]).safeParse(currency);
  if (!p.success || !c.success) return { error: "Choose a plan." };
  const s = await getSession();
  if (!s) return { error: "Please sign up first." };
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  try {
    const product = p.data === "full" ? "biz" : p.data === "inst" ? "biz_inst" : p.data;
    const bundle = product === "biz" || product === "biz_inst";
    const access = await levelAccess(s.uid);
    if (access === true || (product === "career" || product === "career_inst" ? CAREER_LEVELS.every((c) => access.includes(c)) : !bundle && access.includes(product))) return { error: "You already have this level." };
    const r = await initPayment(s.uid, null, product, `${origin}/pay/callback`, c.data);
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
