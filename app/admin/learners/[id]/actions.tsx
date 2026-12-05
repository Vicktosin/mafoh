"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { grantAccessAction, setRoleAction } from "../../../actions/admin";

export function LearnerActions({ id, paid, role }: { id: string; paid: boolean; role: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [r, setR] = useState(role);
  const [m, setM] = useState("");
  const done = (x: { ok: true } | { error: string }) => { setM("error" in x ? x.error : "Saved."); if (!("error" in x)) router.refresh(); };
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <strong>Fix access</strong>
      {!paid && (
        <div className="row nowrap">
          <input className="inp" placeholder="Reason, for example: paid by bank transfer, ref 1234" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="btn btn-secondary btn-sm" onClick={async () => done(await grantAccessAction(id, reason))}>Give Business plan</button>
        </div>
      )}
      <div className="row nowrap">
        <select className="inp" value={r} onChange={(e) => setR(e.target.value)} aria-label="Role">{["learner", "support_admin", "content_admin", "analyst", "super_admin"].map((x) => <option key={x}>{x}</option>)}</select>
        <button className="btn btn-ghost btn-sm" onClick={async () => done(await setRoleAction(id, r))}>Change role</button>
      </div>
      <span className="soft small">Refunds start here once Paystack live keys are set; a super admin approves them.</span>
      {m && <span className="small" role="status" style={{ fontWeight: 600 }}>{m}</span>}
    </div>
  );
}
