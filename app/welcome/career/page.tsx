import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Foh } from "@mafoh/ui";
import { getSession } from "@mafoh/identity/session";
import { updateUser } from "@mafoh/identity/users";
import { levelAccess } from "@mafoh/billing/server";
import { LEVELS } from "@mafoh/learning/curriculum";
import { Confetti } from "@mafoh/ui/confetti";

/** After a career payment: what is unlocked, and where to start. */
async function Inner() {
  const s = await getSession();
  if (!s) redirect("/login");
  const access = await levelAccess(s.uid);
  if (access !== true && !access.length) redirect("/career/levels");
  await updateUser(s.uid, { mode: "career" });
  const codes = access === true ? (["L1", "L2", "CL3"] as const) : access.filter((c) => c !== "BL3");
  return (
    <div className="ob">
      <Confetti />
      <div className="spacer" />
      <Foh mood="proud" size={120} />
      <span className="over coral">Payment successful</span>
      <h1 style={{ fontSize: 34 }}>Welcome to Mafoh for careers</h1>
      <p className="soft" style={{ fontSize: 16 }}>Unlocked: <strong>{codes.map((c) => `Level ${LEVELS[c].n}: ${LEVELS[c].short}`).join(", ")}</strong>. You can add the other levels any time.</p>
      <div className="card stack" style={{ gap: 8 }}>
        <strong>How it works</strong>
        <span className="soft">1. Short videos, then questions from the video.</span>
        <span className="soft">2. Practise every skill on the work laptop simulator: email, reports, spreadsheets, meetings and your job&apos;s own tasks.</span>
        <span className="soft">3. Pass each level to earn a certificate for your CV.</span>
      </div>
      <div className="spacer" />
      <Link className="btn btn-primary btn-block" href="/roadmap">Start learning</Link>
      <Link className="btn btn-ghost btn-block" href="/home">Go home</Link>
    </div>
  );
}

export default function WelcomeCareer() {
  return <Suspense fallback={<div className="ob"><div className="skel" style={{ height: 420, marginTop: 60 }} /></div>}><Inner /></Suspense>;
}
