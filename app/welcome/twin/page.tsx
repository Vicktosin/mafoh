"use client";
import { useRouter } from "next/navigation";
import { Check, Icon, Logo, Spot } from "@mafoh/ui";
import { bizNameOf, useFunnel } from "@mafoh/funnel/store";

/** Twin intro: the ONLY page allowed to use the word twin (shared rule 4). */
export default function TwinIntro() {
  const { s } = useFunnel();
  const router = useRouter();
  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="soft small">Before your map</span></div>
      <span className="over coral">How Mafoh works</span>
      <h1 style={{ fontSize: 32 }}>We&apos;ll create a twin of your business</h1>
      <p className="soft" style={{ fontSize: 16 }}>A twin is a safe copy of {bizNameOf(s)}: the same products, prices, customers and rules. Your AI agents work on it, so you can try anything without risk.</p>
      <div className="twinvis">
        <div className="tv-card"><span className="over">Your real business</span><Spot name="Customers" small /><strong>Real customers</strong><span className="soft small">Real money, real messages</span></div>
        <div className="tv-arrow" aria-hidden="true"><Icon name="check" size={18} /><span>Same products, prices and rules</span></div>
        <div className="tv-card twin"><span className="over">Its twin on Mafoh</span><Spot name="BizMap" small /><strong>Practice customers</strong><span className="soft small">Nothing real is sent or paid</span></div>
      </div>
      <div className="card stack" style={{ gap: 10 }}>
        {[["Same as your business", "You bring in your price list, products and customers. The twin uses them."], ["Zero risk", "Your agents practise on the twin. No real customer or naira is touched."], ["Real when you are ready", "When you finish all levels, you can switch your agents on for your real business."]].map(([h, p]) => (
          <div key={h} className="row nowrap" style={{ alignItems: "flex-start" }}><Check /><span><strong>{h}.</strong> <span className="soft">{p}</span></span></div>
        ))}
      </div>
      <p className="soft small">From here on, we&apos;ll simply call it your business.</p>
      <div className="spacer" />
      <button className="btn btn-primary btn-block" onClick={() => router.push("/checkup/building")}>Got it, build my map</button>
    </div>
  );
}
