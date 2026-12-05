import Link from "next/link";
import { Suspense } from "react";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { runScenes } from "@mafoh/harness/service";
import { getTwinState } from "@mafoh/simulation/store";
import type { Scene } from "@mafoh/simulation/types";
import { learnerSummary } from "../lib/learner";
import { PhoneView } from "./view";

/** Your phone (spec 4): one phone with every built agent's latest work, in explore mode, with background notifications. */
async function Inner() {
  const s = await learnerSummary();
  const latest = new Map<string, string>();
  s.runs.forEach((r) => { if (!latest.has(r.kind)) latest.set(r.kind, r.id); });
  // Switched-on agents first, then the rest of the built agents.
  const kinds = [...latest.keys()].sort((a, b) => Number(!!s.agents.find((x) => x.kind === b)?.live) - Number(!!s.agents.find((x) => x.kind === a)?.live));
  const scenes: Scene[] = [];
  for (const k of kinds) {
    const r = await runScenes(s.uid, latest.get(k)!);
    if (r) scenes.push(...(r.scenes as Scene[]));
  }
  const world = await getTwinState(s.uid);
  const liveNames = s.agents.filter((a) => a.live).map((a) => a.name);
  return (
    <Shell active="labs" phone={false}>
      <h1 style={{ fontSize: 28 }}>Your phone</h1>
      <p className="soft">Everything your agents did, in the apps where it happened. Open any app and look around.</p>
      {scenes.length && world ? (
        <PhoneView scenes={scenes} world={world} agentName={liveNames[0] ?? s.agents[0]?.name ?? "Your agents"} bizType={s.biz?.type ?? 7} live={liveNames.length > 0} />
      ) : (
        <div className="card stack" style={{ alignItems: "flex-start" }}>
          <p className="soft">Build an agent and give it a task. Everything it does will show up on this phone.</p>
          <Link className="btn btn-primary" href="/sims">Build an agent</Link>
        </div>
      )}
    </Shell>
  );
}

export default function PhonePage() {
  return <Suspense fallback={<Skeleton h={560} />}><Inner /></Suspense>;
}
