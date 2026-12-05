"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { decideApprovalAction } from "../actions/app";

export function Decide({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const decide = async (approve: boolean) => { setBusy(true); await decideApprovalAction(id, approve); setBusy(false); router.refresh(); };
  return (
    <div className="row">
      <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => decide(true)}>Approve</button>
      <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => decide(false)}>Decline</button>
    </div>
  );
}
