"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Foh, Icon } from "@mafoh/ui";
import { useFunnel } from "@mafoh/funnel/store";
import { completeCheckupAction, saveCheckupAction } from "../../actions/funnel";

const LINES = ["Sorting your business into its parts", "Finding where your time goes", "Ranking what AI could help with first"];

export default function Building() {
  const { s, set, ready } = useFunnel();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    let done = false;
    (async () => {
      const t0 = Date.now();
      const saved = await saveCheckupAction(s.answers).catch(() => null);
      if (saved && "id" in saved) {
        set({ checkupId: saved.id });
        await completeCheckupAction(saved.id, s.goal).catch(() => null);
      }
      await new Promise((r) => setTimeout(r, Math.max(0, 1400 - (Date.now() - t0))));
      if (!done) router.replace("/map");
    })();
    return () => { done = true; };
    // run once when ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return (
    <div className="ob">
      <div className="spacer" />
      <div className="stack" style={{ alignItems: "flex-start", gap: 14 }}>
        <Foh mood="thinking" size={96} />
        <h1 style={{ fontSize: 30 }}>Building your Business Map</h1>
        <div className="stack" style={{ gap: 8 }} role="status">
          {LINES.map((l, i) => (
            <div key={l} className="bs-row" style={{ animationDelay: `${i * 0.4}s` }}>
              <span className="bs-dot" aria-hidden="true"><Icon name="check" size={14} /></span><span className="soft">{l}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="spacer" />
    </div>
  );
}
