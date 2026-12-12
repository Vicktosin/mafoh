import Link from "next/link";
import { Logo } from "@mafoh/ui";

/** Where people write to about their data or these terms. Change it here and both pages follow. */
// mafoh.com is not registered yet (checked 12 Dec 2026): until it and this mailbox exist, mail here bounces.
export const LEGAL_CONTACT = "hello@mafoh.com";
export const LEGAL_UPDATED = "12 December 2026";

/** Shared layout for the privacy policy and terms: readable on a phone, no login needed. */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <main className="ob" style={{ maxWidth: 720, margin: "0 auto", gap: 14 }}>
      <div className="row between"><Logo /></div>
      <h1 style={{ fontSize: 30 }}>{title}</h1>
      <p className="soft small">Last updated {LEGAL_UPDATED}</p>
      <p>{intro}</p>
      <div className="stack legal" style={{ gap: 14 }}>{children}</div>
      <p className="soft small">
        Questions? Email <a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>.
        {" "}<Link href="/privacy">Privacy policy</Link> · <Link href="/terms">Terms of service</Link>
      </p>
    </main>
  );
}

export function LegalLinks() {
  return (
    <p className="soft small" style={{ textAlign: "center" }}>
      <Link href="/privacy">Privacy policy</Link> · <Link href="/terms">Terms of service</Link>
    </p>
  );
}
