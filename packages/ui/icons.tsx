import Link from "next/link";

const ICO = {
  home: '<path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  roadmap: '<path d="M3 7l6-2.5 6 2.5 6-2.5v13l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4.5v13M15 7v13"/>',
  labs: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/>',
  toolkit: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  profile: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 .2 2 1 3 2 3.2C11 9 11 6 12 3z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  wifi: '<path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0"/><path d="M3 3l18 18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.4 3.3M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/>',
} as const;
export type IconName = keyof typeof ICO;

export function Icon({ name, size }: { name: IconName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICO[name] }}
    />
  );
}

export function Check() {
  return (
    <span style={{ color: "var(--mint-ink)", display: "inline-flex" }}>
      <Icon name="check" size={18} />
    </span>
  );
}

/** Wordmark with the dot on the right. One replaceable component (spec 11). */
export function Logo({ href = "/", onDeep = false }: { href?: string; onDeep?: boolean }) {
  return (
    <Link href={href} className={`logo${onDeep ? " on-deep" : ""}`} aria-label="Mafoh home">
      maf
      <span className="sw" aria-hidden="true">
        <i />
      </span>
      h
    </Link>
  );
}

const C = "#FF5B3A", I = "#1A1B3A", Y = "#FFC53D", W = "#FFFFFF", M = "#1FC28B";
const st = `stroke="${I}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"`;
export const SPOT: Record<string, [string, string]> = {
  Customers: ["var(--sun-soft)", `<path d="M8 9h28a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H20l-8 6v-6H8a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4z" fill="${W}" ${st}/><circle cx="15" cy="20" r="2.2" fill="${C}"/><circle cx="22" cy="20" r="2.2" fill="${C}"/><circle cx="29" cy="20" r="2.2" fill="${C}"/>`],
  Marketing: ["var(--lilac-soft)", `<path d="M7 17h7l17-9v27l-17-9H7z" fill="${C}" ${st}/><path d="M14 26l3 10h5l-2-9" fill="${W}" ${st}/>`],
  Social: ["var(--sun-soft)", `<rect x="12" y="4" width="20" height="36" rx="5" fill="${W}" ${st}/><path d="M22 28s-6.5-3.8-6.5-8.2c0-2.1 1.6-3.6 3.4-3.6 1.3 0 2.4.7 3.1 1.8.7-1.1 1.8-1.8 3.1-1.8 1.8 0 3.4 1.5 3.4 3.6 0 4.4-6.5 8.2-6.5 8.2z" fill="${C}" ${st}/><path d="M19 35h6" ${st}/>`],
  Sales: ["var(--mint-soft)", `<path d="M6 8h15l17 17-13 13L8 21z" fill="${Y}" ${st}/><circle cx="14" cy="15" r="3" fill="${W}" ${st}/>`],
  Stock: ["var(--sun-soft)", `<path d="M6 14l16-8 16 8v18l-16 8-16-8z" fill="${W}" ${st}/><path d="M6 14l16 8 16-8M22 22v18" fill="none" ${st}/>`],
  Money: ["var(--mint-soft)", `<path d="M10 21v8c0 2.8 5.4 5 12 5s12-2.2 12-5v-8" fill="${Y}" ${st}/><path d="M10 13v8c0 2.8 5.4 5 12 5s12-2.2 12-5v-8" fill="${Y}" ${st}/><ellipse cx="22" cy="13" rx="12" ry="5" fill="${Y}" ${st}/>`],
  People: ["var(--lilac-soft)", `<path d="M5 37c1.5-7 6-10 11-10s9.5 3 11 10z" fill="${C}" ${st}/><circle cx="16" cy="16" r="6" fill="${C}" ${st}/><circle cx="30" cy="18" r="5" fill="${W}" ${st}/><path d="M27 28c5 0 8.5 3 10 9" fill="none" ${st}/>`],
  BizMap: ["var(--sun-soft)", `<path d="M5 11l11-4 12 4 11-4v26l-11 4-12-4-11 4z" fill="${W}" ${st}/><path d="M16 7v26M28 11v26" fill="none" ${st}/><circle cx="22" cy="20" r="3.2" fill="${C}"/>`],
  Safe: ["var(--mint-soft)", `<path d="M22 5l14 5v10c0 9-6 15-14 19C14 35 8 29 8 20V10z" fill="${M}" ${st}/><path d="M16 21l4 4 8-9" stroke="${W}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`],
  Week: ["var(--lilac-soft)", `<rect x="6" y="9" width="32" height="28" rx="5" fill="${W}" ${st}/><path d="M6 17h32M14 5v8M30 5v8" fill="none" ${st}/><rect x="12" y="22" width="6" height="5" rx="1.5" fill="${C}"/><rect x="21" y="22" width="6" height="5" rx="1.5" fill="${Y}"/>`],
  Basics: ["var(--sun-soft)", `<path d="M22 6l4.5 9.5L37 17l-7.5 7.2L31.3 35 22 30l-9.3 5 1.8-10.8L7 17l10.5-1.5z" fill="${Y}" ${st}/>`],
  Automate: ["var(--lilac-soft)", `<path d="M25 4L10 25h10l-3 15 17-22H24z" fill="${Y}" ${st}/>`],
  Grow: ["var(--sun-soft)", `<path d="M7 34l11-11 7 7 12-14" stroke="${C}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M28 15h9v9" stroke="${C}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="7" cy="34" r="3" fill="${I}"/>`],
  Web: ["var(--mint-soft)", `<rect x="5" y="8" width="34" height="28" rx="5" fill="${W}" ${st}/><path d="M5 15h34" fill="none" ${st}/><circle cx="10" cy="11.5" r="1.4" fill="${C}"/><circle cx="14.5" cy="11.5" r="1.4" fill="${Y}"/><rect x="10" y="20" width="12" height="10" rx="2" fill="${C}"/><path d="M26 21h8M26 25h8M26 29h5" ${st}/>`],
  Studio: ["var(--lilac-soft)", `<rect x="5" y="7" width="34" height="30" rx="6" fill="${W}" ${st}/><path d="M22 12l2.6 6.4L31 21l-6.4 2.6L22 30l-2.6-6.4L13 21l6.4-2.6z" fill="${Y}" ${st}/>`],
};

export function Spot({ name, small = false }: { name: string; small?: boolean }) {
  const s = SPOT[name] ?? SPOT.BizMap;
  return (
    <span className={`spot${small ? " sm" : ""}`} style={{ background: s[0] }}>
      <svg viewBox="0 0 44 44" aria-hidden="true" dangerouslySetInnerHTML={{ __html: s[1] }} />
    </span>
  );
}
