import Link from "next/link";
import { Foh } from "@mafoh/ui";

export default function PayFailed() {
  return (
    <div className="ob">
      <div className="spacer" />
      <Foh mood="oops" size={100} />
      <h1 style={{ fontSize: 30 }}>Your payment didn&apos;t go through</h1>
      <p className="soft">You were not charged. This usually happens with a weak network or a card limit. Try again, or pay by bank transfer or USSD.</p>
      <div className="spacer" />
      <Link className="btn btn-primary btn-block" href="/pay">Try again</Link>
      <Link className="btn btn-ghost btn-block" href="/map">Not now</Link>
    </div>
  );
}
