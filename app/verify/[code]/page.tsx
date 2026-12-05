import { Suspense } from "react";
import { Foh, Icon, Logo } from "@mafoh/ui";
import { Skeleton } from "@mafoh/ui/shell";
import { verifyCertificate } from "@mafoh/learning/server";

/** Public certificate verification (spec 6.2). Shows only name, level and date. */
async function Inner({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const c = /^[A-F0-9]{6,20}$/.test(code) ? await verifyCertificate(code) : null;
  return (
    <div className="ob">
      <div className="row between"><Logo /></div>
      <div className="spacer" />
      {c ? (
        <div className="cert">
          <span className="chip mint"><Icon name="check" /> Verified certificate</span>
          <div className="seal"><Foh mood="proud" size={54} /></div>
          <h1 style={{ fontSize: 30 }}>{c.name}</h1>
          <p className="soft">completed</p>
          <h2 style={{ fontSize: 24, color: "var(--coral)" }}>{c.cert}</h2>
          <p className="soft small">Level {c.n}: {c.level} · issued {c.issuedAt.toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}</p>
          <p className="soft small">Certificate ID {code}</p>
        </div>
      ) : (
        <div className="card stack" style={{ alignItems: "center", textAlign: "center" }}>
          <Foh mood="oops" size={90} />
          <h1 style={{ fontSize: 26 }}>We could not find this certificate</h1>
          <p className="soft">Check the certificate ID and try again.</p>
        </div>
      )}
      <div className="spacer" />
    </div>
  );
}

export default function Verify(props: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
