import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@mafoh/ui";
import { AdminSignOut } from "./sign-out";
import { AdminError, requireAdmin, type AdminRole } from "@mafoh/admin/auth";

const NAV: [string, string][] = [["/admin", "Overview"], ["/admin/content", "Levels and lessons"], ["/admin/missions", "Missions"], ["/admin/agents", "Agent templates"], ["/admin/ai-keys", "AI keys"], ["/admin/settings", "AI, prices and flags"], ["/admin/learners", "Learners"], ["/admin/audit", "Audit log"]];

/** Runs the page only for allowed admins; sends to 2FA or log-in when needed. */
export async function adminGate(roles: AdminRole[] | undefined, active: string, render: (a: Awaited<ReturnType<typeof requireAdmin>>) => Promise<ReactNode>) {
  let actor: Awaited<ReturnType<typeof requireAdmin>> | null = null;
  let denied = "";
  try {
    actor = await requireAdmin(roles);
  } catch (e) {
    if (e instanceof AdminError && e.message === "2fa") redirect("/admin/2fa");
    if (e instanceof AdminError && e.status === 401) redirect("/admin/login");
    denied = e instanceof AdminError ? e.message : "Admins only.";
  }
  return (
    <div className="ob wide" style={{ maxWidth: 1180, gap: 16 }}>
      <div className="row between"><Logo href="/admin" /><span className="row"><span className="chip line">Admin{actor ? ` · ${actor.role.replace("_", " ")}` : ""}</span>{actor && <AdminSignOut />}</span></div>
      <nav className="tabs" aria-label="Admin">
        {NAV.map(([h, n]) => <Link key={h} className={`tabp ${active === h ? "on" : ""}`} href={h}>{n}</Link>)}
      </nav>
      {actor ? await render(actor) : <div className="card"><strong>{denied}</strong><p className="soft">Ask a super admin for access.</p></div>}
    </div>
  );
}

export const kobo = (k: number) => "₦" + Math.round(k / 100).toLocaleString("en-NG");
export const when = (d: Date | string) => new Date(d).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
