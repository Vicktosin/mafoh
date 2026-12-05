"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { naira } from "@mafoh/shared/format";
import { PLAN_LINES } from "@mafoh/funnel/content";
import { bizNameOf, useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { confirmPaymentAction, payInfoAction, startPaymentAction } from "../actions/pay";

type Info = Awaited<ReturnType<typeof payInfoAction>>;

export default function Pay() {
  const { s, set } = useFunnel();
  const router = useRouter();
  const [info, setInfo] = useState<Info | null>(null);
  const [plan, setPlan] = useState<"full" | "inst">("full");
  const [modal, setModal] = useState<{ reference: string; amountKobo: number } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { payInfoAction().then(setInfo); track("paywall_viewed", {}); }, []);

  if (!info) return <div className="ob"><div className="skel" style={{ height: 420, marginTop: 60 }} /></div>;
  if (info.paid) return (
    <div className="ob"><div className="row between"><Logo /></div><div className="spacer" />
      <h1 style={{ fontSize: 28 }}>You already have the Business plan</h1><p className="soft">Everything is unlocked. Enjoy.</p>
      <Link className="btn btn-primary btn-block" href="/home">Go home</Link><div className="spacer" /></div>
  );
  const inst = plan === "inst";
  const base = inst ? info.inst : info.full;
  const amount = (base - Math.min(base, info.discount)) / 100;

  const start = async () => {
    if (!info.loggedIn) { router.push("/signup"); return; }
    setBusy(true); setErr("");
    track("payment_started", { plan });
    const r = await startPaymentAction(plan);
    setBusy(false);
    if ("error" in r) return setErr(r.error ?? "");
    if (r.url) { location.href = r.url; return; }
    setModal({ reference: r.reference, amountKobo: r.amountKobo });
  };
  const finish = async (sim: "success" | "failed") => {
    if (!modal) return;
    setBusy(true);
    const r = await confirmPaymentAction(modal.reference, sim);
    setBusy(false); setModal(null);
    if (r.ok) { track("payment_succeeded", { plan, amount: modal.amountKobo / 100 }); router.push("/welcome/business"); }
    else { track("payment_failed", { reason: String(r.reason) }); router.push("/pay/failed"); }
  };

  return (
    <div className="ob">
      <div className="row between"><Logo /><BackLink href="/preview/day" /></div>
      <span className="over coral">Mafoh for Business</span>
      <h1 style={{ fontSize: 30 }}>Put AI to work in {bizNameOf(s)}, safely</h1>
      <div className="seg" role="group" aria-label="How to pay" style={{ alignSelf: "flex-start" }}>
        <button aria-pressed={!inst} onClick={() => setPlan("full")}>Pay once</button>
        <button aria-pressed={inst} onClick={() => setPlan("inst")}>{info.instParts} instalments</button>
      </div>
      <div className="card stack" style={{ gap: 6 }}>
        <div className="row" style={{ alignItems: "baseline", gap: 8 }}>
          <span className="disp" style={{ fontSize: 44 }}>{naira(amount)}</span>
          <span className="soft">{inst ? (info.instDone ? `payment ${info.instDone + 1} of ${info.instParts}` : `today, then ${info.instParts - 1} more payments`) : "one payment"}</span>
        </div>
        <span className="chip mint" style={{ alignSelf: "flex-start" }}>{inst ? "Each payment unlocks the next part" : `Save ${naira((info.list - info.full) / 100)} on the full plan`}</span>
        {info.discount > 0 && <span className="chip sun" style={{ alignSelf: "flex-start" }}>Invite discount: {naira(info.discount / 100)} off this payment</span>}
      </div>
      <div className="stack" style={{ gap: 10 }}>
        {PLAN_LINES.map((x) => <div key={x} className="row nowrap" style={{ alignItems: "flex-start", gap: 10 }}><Check /><span>{x}</span></div>)}
      </div>
      <Link className="btn btn-ghost btn-sm" href="/curriculum" style={{ alignSelf: "flex-start" }}>See everything you will learn</Link>
      <p className="soft small">Pay with card, bank transfer or USSD through Paystack. You pay for the plan, not for time, so pausing never costs you.</p>
      <div className="err" role="alert">{err}</div>
      <div className="spacer" />
      <button className="btn btn-primary btn-block" disabled={busy} onClick={start}>Pay {naira(amount)} with Paystack</button>
      <button className="btn btn-ghost btn-block" onClick={() => { set({ notNow: true }); router.push("/map"); }}>Not now</button>
      {modal && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Payment">
          <div className="modal">
            <span className="over">Test mode</span>
            <h2 style={{ fontSize: 24 }}>The Paystack checkout opens here</h2>
            <p className="soft">With live keys, you pay {naira(modal.amountKobo / 100)} by card, bank transfer or USSD. Choose what happens in this test.</p>
            <button className="btn btn-primary btn-block" disabled={busy} onClick={() => finish("success")}>Payment goes through</button>
            <button className="btn btn-secondary btn-block" disabled={busy} onClick={() => finish("failed")}>Payment fails</button>
            <button className="btn btn-ghost btn-block" onClick={() => setModal(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
