"use client";
/**
 * Career agent builder and practice run. The learner picks the agent's tools, its instructions and whether risky
 * actions wait for approval, then watches it work on the laptop (or phone) simulator. Mistakes come straight from what
 * they set up. Used by career Level 3 lessons and the career practice page.
 */
import { useMemo, useState } from "react";
import { Foh, Icon } from "@mafoh/ui";
import { WorkPlayer } from "@mafoh/ui/work";
import { CAREER_AGENTS, type CareerConfig } from "@mafoh/career/agents";
import type { CareerAgentId } from "@mafoh/career/content";
import { careerScenes, careerScore } from "@mafoh/career/scenes";
import type { WorkWorld } from "@mafoh/career/world";

export const PASS_SCORE = 80;

export function CareerLab({ agent, world, onPass, passLabel = "Continue" }: { agent: CareerAgentId; world: WorkWorld; onPass?: (score: number, cfg: CareerConfig) => void; passLabel?: string }) {
  const A = CAREER_AGENTS[agent];
  const [cfg, setCfg] = useState<CareerConfig>({ tools: {}, approve: false, guide: {} });
  const [run, setRun] = useState<{ n: number; cfg: CareerConfig } | null>(null);
  const [ended, setEnded] = useState(false);
  const scenes = useMemo(() => (run ? careerScenes(agent, world, run.cfg) : null), [agent, world, run]);
  const result = useMemo(() => (scenes ? careerScore(scenes) : null), [scenes]);
  const nTools = Object.values(cfg.tools).filter(Boolean).length;
  const hasRisky = A.tools.some((t) => t.risky);

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="card stack" style={{ gap: 12, padding: 16 }}>
        <span className="over coral">Build {A.name}, your {A.title.toLowerCase()}</span>
        <span className="soft">{A.does}.</span>
        <div className="stack" style={{ gap: 6 }}>
          <strong>1. Tools: what can {A.name} use?</strong>
          <div className="row">
            {A.tools.map((t) => (
              <button key={t.id} type="button" className="pick" aria-pressed={!!cfg.tools[t.id]} title={t.desc} onClick={() => setCfg({ ...cfg, tools: { ...cfg.tools, [t.id]: !cfg.tools[t.id] } })}>
                {cfg.tools[t.id] && <Icon name="check" />}{t.label}{t.risky ? " ⚠" : ""}
              </button>
            ))}
          </div>
          <span className="soft small">⚠ acts for you: sending, booking, money or decisions about people.</span>
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <strong>2. Instructions: what should {A.name} always do?</strong>
          {A.guide.map(([k, text]) => (
            <label key={k} className="cb"><input type="checkbox" checked={!!cfg.guide[k]} onChange={(e) => setCfg({ ...cfg, guide: { ...cfg.guide, [k]: e.target.checked } })} /><span>{text}</span></label>
          ))}
        </div>
        {hasRisky && (
          <div className="stack" style={{ gap: 6 }}>
            <strong>3. Approval</strong>
            <label className="cb"><input type="checkbox" checked={cfg.approve} onChange={(e) => setCfg({ ...cfg, approve: e.target.checked })} /><span>Ask me before anything ⚠ goes out</span></label>
          </div>
        )}
        <button type="button" className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={nTools === 0} onClick={() => { setEnded(false); setRun({ n: (run?.n ?? 0) + 1, cfg: { tools: { ...cfg.tools }, approve: cfg.approve, guide: { ...cfg.guide } } }); }}>
          {run ? "Run it again" : `Run ${A.name} on a real task`}
        </button>
        {nTools === 0 && <span className="soft small">Pick at least one tool.</span>}
      </div>

      {scenes && (
        <div className="card stack" style={{ gap: 10, padding: 14 }}>
          <span className="over coral">{A.name} at work · {world.company}</span>
          <WorkPlayer key={run!.n} scenes={scenes} agentName={A.name} apps={A.apps} company={world.company} onEnd={() => setEnded(true)} />
        </div>
      )}

      {result && ended && (
        <div className={`feedback${result.score >= PASS_SCORE ? "" : " warn"}`} style={{ alignItems: "flex-start" }}>
          <Foh mood={result.score >= PASS_SCORE ? "cheering" : "oops"} size={44} />
          <span className="stack" style={{ gap: 6 }}>
            <strong>Score: {result.score} of 100{result.score >= PASS_SCORE ? ". Passed." : `. ${PASS_SCORE} to pass.`}</strong>
            {result.mistakes.length ? <span>What went wrong: {result.mistakes.slice(0, 3).join(". ")}.{result.mistakes.length > 3 ? ` And ${result.mistakes.length - 3} more.` : ""}</span> : <span>No mistakes. That&apos;s an agent you can trust at work.</span>}
            {result.score < PASS_SCORE && <span className="small">Change the tools, instructions or approval above, then run it again.</span>}
            {result.score >= PASS_SCORE && onPass && <button type="button" className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => onPass(result.score, run!.cfg)}>{passLabel}</button>}
          </span>
        </div>
      )}
    </div>
  );
}
