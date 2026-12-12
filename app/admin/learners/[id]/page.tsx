import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { learnerDetail } from "@mafoh/admin/api";
import { adminGate, when } from "../../ui";
import { money } from "@mafoh/shared/format";
import { LearnerActions } from "./actions";

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  return adminGate(["support_admin"], "/admin/learners", async (a) => {
    const d = await learnerDetail(a, id);
    if (!d) notFound();
    const paid = d.entitlements.some((e) => e.product === "biz");
    return (
      <>
        <Link className="btn btn-ghost btn-sm" href="/admin/learners" style={{ alignSelf: "flex-start" }}>Back to learners</Link>
        <h1 style={{ fontSize: 26 }}>{d.user.name ?? "No name"}</h1>
        <p className="soft">{d.user.deletedAt ? "Closed account" : [d.user.email, d.user.phone].filter(Boolean).join(" · ")} · joined {when(d.user.createdAt)} · role {d.user.role}</p>
        <div className="sims">
          <div className="card stat"><span className="over">Plan</span><div className="disp num">{paid ? "Business" : "Free"}</div></div>
          <div className="card stat"><span className="over">Lessons started or done</span><div className="disp num">{d.lessonsTouched}</div></div>
          <div className="card stat"><span className="over">Practice runs</span><div className="disp num">{d.runs}</div></div>
          <div className="card stat"><span className="over">Certificates</span><div className="disp num">{d.certs.length}</div></div>
        </div>
        <div className="card stack" style={{ gap: 6 }}>
          <strong>Payments</strong>
          {d.payments.length ? d.payments.map((p) => <span key={p.reference} className="small">{when(p.createdAt)} · {p.product} · {money(p.amountKobo, p.currency)} · <strong>{p.status}</strong> · {p.reference}</span>) : <span className="soft small">No payments.</span>}
        </div>
        <p className="soft small">Business data (uploads, prices, customers) stays private and is not shown here. Opening this page is recorded in the audit log.</p>
        <LearnerActions id={id} paid={paid} role={d.user.role} />
      </>
    );
  });
}

export default function LearnerPage(props: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
