import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { BackLink } from "@mafoh/ui/prefs";
import { learnerSummary } from "../../lib/learner";
import { Locked } from "../../components/parts";

async function Inner({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const s = await learnerSummary();
  const L = s.levels.find((l) => l.code === code);
  if (!L) notFound();
  if (!L.passed || !L.verifyCode) return <Shell active="toolkit"><Locked title="No certificate yet" text="Pass the level challenge to earn it." href="/roadmap" cta="Go to my roadmap" /></Shell>;
  return (
    <Shell active="toolkit">
      <div className="row between"><BackLink href="/toolkit" label="Toolkit" /><Link className="btn btn-secondary btn-sm" href={`/share/${code}`}>Share</Link></div>
      <div className="cert">
        <span className="motif" style={{ background: "var(--coral)", width: 160, height: 56, right: -40, top: 20, opacity: 0.15 }} />
        <Logo />
        <span className="over">Certificate of completion</span>
        <div className="seal"><Foh mood="proud" size={54} /></div>
        <h1 style={{ fontSize: 30 }}>{s.user.name || "Mafoh learner"}</h1>
        <p className="soft">has completed</p>
        <h2 style={{ fontSize: 24, color: "var(--coral)" }}>{L.cert}</h2>
        <p className="soft small">Level {L.n}: {L.name} · {L.lessons.length} lessons and the level challenge{s.biz ? ` · ${s.biz.name}` : ""}</p>
        <p className="soft small">Verify at mafoh.com/verify/{L.verifyCode}</p>
        <Link className="btn btn-ghost btn-sm" href={`/verify/${L.verifyCode}`}>Open the verification page</Link>
      </div>
    </Shell>
  );
}

export default function CertPage(props: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
