"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { getSession } from "@mafoh/identity/session";
import { initPayment, verifyPayment, hasBusinessPlan, testMode, getPrice, paidParts, paymentOwner, referralDiscountKobo } from "@mafoh/billing/server";

export async function payInfoAction() {
  const s = await getSession();
  const [full, inst] = await Promise.all([getPrice("biz"), getPrice("biz_inst")]);
  const instDone = s ? (await paidParts(s.uid, "biz_inst")).length : 0;
  const discount = s ? await referralDiscountKobo(s.uid, full?.amountKobo ?? 4_500_000) : 0;
  return {
    discount,
    loggedIn: !!s, paid: s ? await hasBusinessPlan(s.uid) : false, test: testMode(),
    full: full?.amountKobo ?? 4_500_000, list: full?.listKobo ?? 5_000_000, inst: inst?.amountKobo ?? 1_500_000, instParts: inst?.parts ?? 3, instDone,
  };
}

export async function startPaymentAction(plan: unknown) {
  const p = z.enum(["full", "inst"]).safeParse(plan);
  if (!p.success) return { error: "Choose a plan." };
  const s = await getSession();
  if (!s) return { error: "Please sign up first." };
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  try {
    const r = await initPayment(s.uid, null, p.data === "full" ? "biz" : "biz_inst", `${origin}/pay/callback`);
    return { reference: r.reference, amountKobo: r.amountKobo, url: r.authorizationUrl, test: r.test };
  } catch (e) {
    return { error: e instanceof Error && e.message === "All instalments are paid" ? "All instalments are paid." : "We could not start the payment. Check your connection and try again." };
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
