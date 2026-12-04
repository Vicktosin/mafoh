"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * Horizontally scrolling tabs with swipe cues (build prompts B7): edge fade, peek animation on
 * first view, hint line with hand and "n of N", desktop arrows, drag and wheel scroll.
 */
export function SwipeTabs({ tabs, active }: { tabs: { id: string; label: string; href: string }[]; active: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const [hover, setHover] = useState(false);
  const on = Math.max(0, tabs.findIndex((t) => t.id === active));

  useEffect(() => {
    const t = ref.current;
    if (!t) return;
    setHover(matchMedia("(hover:hover)").matches);
    const upd = () => { const max = t.scrollWidth - t.clientWidth; setEdge({ l: t.scrollLeft > 4, r: t.scrollLeft < max - 4 }); };
    const a = t.children[on] as HTMLElement | undefined;
    if (a) t.scrollLeft = Math.max(0, a.offsetLeft - t.clientWidth / 2 + a.offsetWidth / 2);
    upd();
    t.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    const wheel = (e: WheelEvent) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && t.scrollWidth > t.clientWidth) { t.scrollLeft += e.deltaY; e.preventDefault(); } };
    t.addEventListener("wheel", wheel, { passive: false });
    let peek: ReturnType<typeof setTimeout> | undefined, back: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!sessionStorage.getItem("twPeek") && t.scrollWidth > t.clientWidth) {
        sessionStorage.setItem("twPeek", "1");
        const s0 = t.scrollLeft;
        peek = setTimeout(() => t.scrollTo({ left: s0 + 90, behavior: "smooth" }), 700);
        back = setTimeout(() => t.scrollTo({ left: s0, behavior: "smooth" }), 1500);
      }
    } catch {}
    // drag to scroll with a mouse
    let dx: number | null = null, sl = 0, moved = false;
    const down = (e: MouseEvent) => { dx = e.clientX; sl = t.scrollLeft; moved = false; };
    const move = (e: MouseEvent) => { if (dx == null) return; const d = e.clientX - dx; if (Math.abs(d) > 4) moved = true; t.scrollLeft = sl - d; };
    const up = () => { dx = null; };
    const click = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    t.addEventListener("mousedown", down);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    t.addEventListener("click", click, true);
    return () => {
      clearTimeout(peek); clearTimeout(back);
      t.removeEventListener("scroll", upd); window.removeEventListener("resize", upd); t.removeEventListener("wheel", wheel);
      t.removeEventListener("mousedown", down); window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); t.removeEventListener("click", click, true);
    };
  }, [on]);

  const by = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.7, behavior: "smooth" });
  return (
    <>
      <div className={`tabs-wrap${edge.l ? " can-l" : ""}${edge.r ? " can-r" : ""}`}>
        <button className="tw-arr l" aria-label="Previous options" onClick={() => by(-1)}>‹</button>
        <div className="tabs" role="tablist" ref={ref}>
          {tabs.map((t) => (
            <Link key={t.id} role="tab" className={`tabp ${t.id === active ? "on" : ""}`} href={t.href} aria-selected={t.id === active} draggable={false}>{t.label}</Link>
          ))}
        </div>
        <button className="tw-arr r" aria-label="More options" onClick={() => by(1)}>›</button>
      </div>
      {tabs.length >= 3 && (
        <div className="tw-hint">
          <span className="tw-hand" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10l4.2.9a2 2 0 0 1 1.6 2.2l-.6 4.4A3 3 0 0 1 14.2 20H11a3 3 0 0 1-2.4-1.2L5.4 14.6a1.4 1.4 0 0 1 2.1-1.8L9 14.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <span>{hover ? "Use the arrows or scroll sideways" : "Swipe sideways"} to see all {tabs.length} simulations · {on + 1} of {tabs.length}</span>
        </div>
      )}
    </>
  );
}

export function PrevNext({ tabs, active, onNext }: { tabs: { id: string; label: string; href: string }[]; active: string; onNext?: () => void }) {
  const on = Math.max(0, tabs.findIndex((t) => t.id === active));
  const prev = tabs[on - 1], next = tabs[on + 1];
  return (
    <nav className="pv-steps" aria-label="Simulations">
      {prev ? <Link className="btn btn-ghost" href={prev.href}>‹ {prev.label}</Link> : <span />}
      <span className="soft small">{on + 1} of {tabs.length}</span>
      {next ? <Link className="btn btn-primary" href={next.href} onClick={onNext}>Next: {next.label} ›</Link> : <span />}
    </nav>
  );
}
