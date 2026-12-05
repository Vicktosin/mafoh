import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { auditLogPage } from "@mafoh/admin/api";
import { adminGate, when } from "../ui";

const short = (v: unknown) => { const s = v == null ? "" : JSON.stringify(v); return s.length > 140 ? s.slice(0, 140) + "..." : s; };

async function Inner() {
  return adminGate([], "/admin/audit", async (a) => {
    const rows = await auditLogPage(a);
    return (
      <>
        <h1 style={{ fontSize: 28 }}>Audit log</h1>
        <p className="soft">Every admin and AI agent change, with before and after. The latest 50.</p>
        <div className="stack" style={{ gap: 8 }}>
          {rows.map((r) => (
            <div key={r.id} className="card stack" style={{ gap: 4, padding: 14 }}>
              <div className="row between"><strong>{r.action} · {r.entity}</strong><span className="soft small">{when(r.at)} · {r.actorKind === "agent" ? "AI agent" : "person"}</span></div>
              {r.before != null && <span className="soft small" style={{ fontFamily: "monospace", overflowWrap: "anywhere" }}>Before: {short(r.before)}</span>}
              {r.after != null && <span className="soft small" style={{ fontFamily: "monospace", overflowWrap: "anywhere" }}>After: {short(r.after)}</span>}
            </div>
          ))}
          {!rows.length && <p className="soft">No changes yet.</p>}
        </div>
      </>
    );
  });
}

export default function Audit() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
