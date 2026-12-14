"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { AGENTS, JOBS } from "@mafoh/agents/catalogue";
import { bizNameOf, useFunnel } from "@mafoh/funnel/store";
import { track } from "@mafoh/engagement/analytics";
import { imagineAction } from "../actions/funnel";

export default function Imagine() {
  const { s, set } = useFunnel();
  const router = useRouter();
  const [err, setErr] = useState("");
  const name = s.agentName;
  const build = () => {
    if (!name.trim()) return setErr("Give your agent a name, or tap one of the suggestions.");
    if (!s.agentJobs.length) return setErr("Pick at least one thing for it to take care of.");
    track("imagine_built", { jobs: s.agentJobs });
    imagineAction(s.checkupId, name.trim(), s.agentJobs);
    router.push("/imagine/build");
  };
  return (
    <div className="ob">
      <div className="row between"><Logo /><BackLink href="/opportunities" label="My opportunities" /></div>
      <span className="chip lilac" style={{ alignSelf: "flex-start" }}>Imagine it</span>
      <h1 style={{ fontSize: 32 }}>Imagine you built your own {s.pickedKind ? AGENTS[s.pickedKind].title.toLowerCase() : "AI agent"} for {bizNameOf(s)}</h1>
      <p className="soft" style={{ fontSize: 16 }}>An agent is AI that works for you: it answers customers, sells, posts and keeps watch. First, give yours a name.</p>
      <label className="fl">Your agent&apos;s name
        <input className="inp" value={name} onChange={(e) => { set({ agentName: e.target.value.slice(0, 16) }); setErr(""); }} placeholder="For example: Dash" maxLength={16} />
      </label>
      <div className="row">
        {["Dash", "Ada", "Tunde", "Amaka", "Sabi"].map((n) => (
          <button key={n} className="pick" aria-pressed={name === n} onClick={() => set({ agentName: n })}>{n}</button>
        ))}
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <span className="fl">What should it take care of?</span>
        <span className="soft small">{s.pickedKind ? "Your pick is ticked. Add more if you like, or change it." : "Pick one or more."}</span>
        {JOBS.map(([id, n, d]) => (
          <button key={id} className="opt" aria-pressed={s.agentJobs.includes(id)} onClick={() => set((c) => ({ agentJobs: c.agentJobs.includes(id) ? c.agentJobs.filter((x) => x !== id) : [...c.agentJobs, id] }))}>
            <span className="dot sq" />
            <span className="stack" style={{ gap: 0 }}><strong>{n}</strong><span className="soft small">{d}</span></span>
          </button>
        ))}
      </div>
      <div className="err" role="alert">{err}</div>
      <div className="spacer" />
      <button className="btn btn-primary btn-block" onClick={build}>Build my agent</button>
    </div>
  );
}
