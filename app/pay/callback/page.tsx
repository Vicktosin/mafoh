"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Foh } from "@mafoh/ui";
import { confirmPaymentAction } from "../../actions/pay";

/** Paystack returns here with ?reference=. The server verifies before anything unlocks. */
function Verify() {
  const q = useSearchParams();
  const router = useRouter();
  useEffect(() => {
    const ref = q.get("reference") ?? q.get("trxref");
    if (!ref) { router.replace("/pay/failed"); return; }
    confirmPaymentAction(ref, undefined).then((r) => router.replace(r.ok ? "/welcome/business" : "/pay/failed"));
  }, [q, router]);
  return null;
}

export default function Callback() {
  return (
    <div className="ob">
      <div className="spacer" />
      <Foh mood="thinking" size={96} />
      <h1 style={{ fontSize: 28 }}>Checking your payment</h1>
      <p className="soft" role="status">This takes a few seconds. Please keep this page open.</p>
      <Suspense><Verify /></Suspense>
      <div className="spacer" />
    </div>
  );
}
