import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Foh } from "@mafoh/ui";
import { getSession } from "@mafoh/identity/session";
import { levelAccess } from "@mafoh/billing/server";
import { LEVELS } from "@mafoh/learning/curriculum";
import { getBusiness } from "@mafoh/business/server";
import { Confetti } from "@mafoh/ui/confetti";

async function WelcomeInner() {
  const s = await getSession();
  if (!s) redirect("/login");
  const access = await levelAccess(s.uid);
  if (access !== true && !access.length) redirect("/levels");
  const unlocked = access === true ? null : access.map((c) => `Level ${LEVELS[c].n}: ${LEVELS[c].short}`).join(", ");
  const biz = await getBusiness(s.uid);
  return (
    <div className="ob">
      <Confetti />
      <div className="spacer" />
      <Foh mood="proud" size={120} />
      <span className="over coral">Payment successful</span>
      <h1 style={{ fontSize: 34 }}>Welcome to Mafoh for Business</h1>
      <p className="soft" style={{ fontSize: 16 }}>{unlocked ? <>Unlocked for {biz?.name ?? "your business"}: <strong>{unlocked}</strong>. You can add the other levels any time.</> : <>Everything for {biz?.name ?? "your business"} is unlocked: the agent builder, your lessons and your Toolkit.</>}</p>
      <div className="card stack" style={{ gap: 8 }}>
        <strong>Two quick steps</strong>
        <span className="soft">1. Bring in your business data: price list, photos, customers. About 5 minutes.</span>
        <span className="soft">2. A 5-minute check finds where your lessons should start.</span>
      </div>
      <div className="spacer" />
      <Link className="btn btn-primary btn-block" href="/data?next=1">Bring in my business data</Link>
      <Link className="btn btn-ghost btn-block" href="/home">Skip for now</Link>
    </div>
  );
}

export default function WelcomeBusiness() {
  return (
    <Suspense fallback={<div className="ob"><div className="skel" style={{ height: 420, marginTop: 60 }} /></div>}>
      <WelcomeInner />
    </Suspense>
  );
}