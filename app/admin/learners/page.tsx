import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { searchLearners } from "@mafoh/admin/api";
import { adminGate, when } from "../ui";

async function Inner({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  return adminGate(["support_admin"], "/admin/learners", async (a) => {
    const rows = await searchLearners(a, q);
    return (
      <>
        <h1 style={{ fontSize: 28 }}>Learners</h1>
        <form className="row nowrap" action="/admin/learners">
          <input className="inp" name="q" defaultValue={q} placeholder="Search by name, email or phone" aria-label="Search learners" />
          <button className="btn btn-secondary btn-sm" type="submit">Search</button>
        </form>
        <div className="card lvlcard" style={{ padding: "8px 16px" }}>
          {rows.length ? rows.map((u) => (
            <Link key={u.id} className="lrow" href={`/admin/learners/${u.id}`}>
              <span className="st">{(u.name ?? "?")[0]}</span>
              <span className="t">{u.name ?? "No name"}<span className="soft small" style={{ display: "block" }}>{[u.email, u.phone].filter(Boolean).join(" Â· ") || "Closed account"} Â· joined {when(u.createdAt)}</span></span>
              {u.role !== "learner" && <span className="chip lilac">{u.role.replace("_", " ")}</span>}
            </Link>
          )) : <p className="soft" style={{ padding: 12 }}>No learners found.</p>}
        </div>
      </>
    );
  });
}

export default function Learners(props: { searchParams: Promise<{ q?: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
