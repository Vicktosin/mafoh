import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, Logo, type IconName } from "./icons";
import { InstallButton } from "./install";

export type NavKey = "home" | "roadmap" | "labs" | "toolkit" | "profile";
const NAV: [NavKey, string, string, IconName][] = [
  ["home", "Home", "/home", "home"],
  ["roadmap", "Roadmap", "/roadmap", "roadmap"],
  ["labs", "Simulators", "/sims", "labs"],
  ["toolkit", "Toolkit", "/toolkit", "toolkit"],
  ["profile", "Profile", "/profile", "profile"],
];

/** App shell (prototype `shell`): side panel and rail on desktop, bottom tab bar on phones, floating Phone button. */
export function Shell({ active, children, rail, phone = true }: { active: NavKey; children: ReactNode; rail?: ReactNode; phone?: boolean }) {
  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Main">
        <div style={{ padding: "0 14px 22px" }}><Logo href="/home" /></div>
        {NAV.map(([k, n, h, ic]) => (
          <Link key={k} className={`navi ${active === k ? "on" : ""}`} href={h} aria-current={active === k ? "page" : undefined} data-nav={k}>
            <Icon name={ic} />{n}
          </Link>
        ))}
        <div className="spacer" />
        <div className="card deep stack" style={{ gap: 8, padding: 16, borderRadius: 20 }}>
          <strong>Install Mafoh</strong>
          <span style={{ fontSize: 13, color: "var(--lilac)" }}>Open it like an app, even on a weak network.</span>
          <InstallButton />
        </div>
      </nav>
      <main className="main" id="main">{children}</main>
      {rail && <aside className="rail">{rail}</aside>}
      <nav className="tabbar" aria-label="Main">
        {NAV.map(([k, n, h, ic]) => (
          <Link key={k} className={`tab ${active === k ? "on" : ""}`} href={h} aria-current={active === k ? "page" : undefined} data-nav={k}>
            <Icon name={ic} />{n}
          </Link>
        ))}
      </nav>
      {phone && (
        <Link className="ph-fab" href="/phone" aria-label="Open your phone">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6" fill="none" stroke="#fff" strokeWidth="2" /><path d="M10.5 18.5h3" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>
          <span>Phone</span>
        </Link>
      )}
    </div>
  );
}

export function Skeleton({ h = 420 }: { h?: number }) {
  return <div className="ob wide"><div className="skel" style={{ height: h, marginTop: 60 }} /></div>;
}
