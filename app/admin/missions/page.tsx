import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { listMissions } from "@mafoh/admin/api";
import { adminGate } from "../ui";
import { MissionForm, RulesForm } from "./form";

const LEVELS = ["L1", "L2", "BL3", "CL3", "L4"];

async function Inner() {
  return adminGate(["content_admin"], "/admin/missions", async (a) => {
    const { missions, rules } = await listMissions(a);
    return (
      <>
        <h1 style={{ fontSize: 28 }}>Missions</h1>
        <p className="soft">Each lesson in Levels 1 and 2 ends with a mission on the learner&apos;s own phone. Edit the words, the star thresholds, the hint and &quot;Show me how&quot;. Scoring logic stays in code.</p>
        <div className="card stack" style={{ gap: 10 }}>
          <strong style={{ fontSize: 17 }}>Pass rules per level</strong>
          <span className="soft small">Minimum stars per mission, challenge pass mark (of 5), and after how many tries Foh offers a hint and &quot;Show me how&quot;. Only a super admin can save these.</span>
          {LEVELS.map((c) => <RulesForm key={c} code={c} rules={(rules[`level.${c}.rules`] ?? {}) as Record<string, number>} />)}
        </div>
        {missions.map((m) => {
          const c = m.config as Record<string, unknown>;
          return (
            <MissionForm key={m.id} id={m.id} type={m.type} status={m.status} version={m.version}
              m={{ title: m.title, goal: String(c.goal ?? ""), steps: (c.steps as string[]) ?? [], success: c.success as { text: string; total: number; th: [number, number, number] }, hint: String(c.hint ?? ""), showMe: (c.showMe as { steps: string[]; example?: string }) ?? { steps: [] }, responses: (c.responses as Record<string, unknown>) ?? {} }} />
          );
        })}
      </>
    );
  });
}

export default function Missions() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
