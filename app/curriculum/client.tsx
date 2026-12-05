"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { track } from "@mafoh/engagement/analytics";

export function CurriculumTracker() {
  useEffect(() => { track("curriculum_viewed", {}); }, []);
  return null;
}

/** Expandable lesson list. Opens itself when the page is linked to this level (/curriculum#level-2). */
export function LevelDetails({ level, count, children }: { level: string; count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const n = { L1: 1, L2: 2, BL3: 3, L4: 4 }[level];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opens the level the shared link points to
    if (location.hash === `#level-${n}`) setOpen(true);
  }, [level]);
  return (
    <details open={open} onToggle={(e) => { const o = (e.target as HTMLDetailsElement).open; setOpen(o); if (o) track("curriculum_level_opened", { level }); }}>
      <summary>See all {count} lessons</summary>
      {children}
    </details>
  );
}

export function CtaLink({ where, label = "Start my free AI Business Check-up" }: { where: string; label?: string }) {
  return <Link className="btn btn-primary" href="/checkup" onClick={() => track("curriculum_cta_clicked", { where })}>{label}</Link>;
}
