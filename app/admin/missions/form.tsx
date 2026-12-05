"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateMissionAction, setSettingAction } from "../../actions/admin";

interface M { title: string; goal: string; steps: string[]; success: { text: string; total: number; th: [number, number, number] }; hint: string; showMe: { steps: string[]; example?: string }; responses: Record<string, unknown> }
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export function MissionForm({ id, type, status, version, m }: { id: string; type: string; status: string; version: number; m: M }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(m);
  const [st, setSt] = useState(status);
  const [json, setJson] = useState(JSON.stringify(m.responses, null, 2));
  const [msg, setMsg] = useState("");
  const save = async () => {
    let responses: Record<string, unknown>;
    try { responses = JSON.parse(json); } catch { setMsg("Mission content must be valid JSON."); return; }
    const r = await updateMissionAction(id, { ...f, responses, status: st });
    setMsg("error" in r ? r.error : "Saved.");
    if (!("error" in r)) router.refresh();
  };
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <div className="row between">
        <strong style={{ fontSize: 17 }}>{id} · {m.title} <span className="soft small">({type}, v{version})</span></strong>
        <span className="row"><span className={`chip ${status === "published" ? "mint" : "line"}`}>{status}</span><button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)}>{open ? "Close" : "Edit"}</button></span>
      </div>
      {open && (
        <>
          <label className="fl">Title<input className="inp" value={f.title} maxLength={80} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
          <label className="fl">Goal ({"{prod}"}, {"{price}"}, {"{biz}"} are filled from the learner&apos;s business)<textarea rows={2} value={f.goal} onChange={(e) => setF({ ...f, goal: e.target.value })} /></label>
          <label className="fl">Steps (one per line)<textarea rows={4} value={f.steps.join("\n")} onChange={(e) => setF({ ...f, steps: lines(e.target.value) })} /></label>
          <div className="row">
            <label className="fl">Success text<input className="inp" value={f.success.text} onChange={(e) => setF({ ...f, success: { ...f.success, text: e.target.value } })} /></label>
            {[0, 1, 2].map((i) => (
              <label key={i} className="fl" style={{ maxWidth: 110 }}>{i + 1} star{i ? "s" : ""} at<input className="inp" type="number" min={0} max={f.success.total} value={f.success.th[i]}
                onChange={(e) => { const th = [...f.success.th] as [number, number, number]; th[i] = Number(e.target.value); setF({ ...f, success: { ...f.success, th } }); }} /></label>
            ))}
            <span className="soft small" style={{ alignSelf: "center" }}>out of {f.success.total}</span>
          </div>
          <label className="fl">Foh&apos;s hint (after the set number of tries)<textarea rows={2} value={f.hint} onChange={(e) => setF({ ...f, hint: e.target.value })} /></label>
          <label className="fl">Show me how (one step per line)<textarea rows={4} value={f.showMe.steps.join("\n")} onChange={(e) => setF({ ...f, showMe: { ...f.showMe, steps: lines(e.target.value) } })} /></label>
          <label className="fl">Example prompt (optional)<input className="inp" value={f.showMe.example ?? ""} onChange={(e) => setF({ ...f, showMe: { ...f.showMe, example: e.target.value || undefined } })} /></label>
          <label className="fl">Mission content (JSON: messages, drafts, jobs, replies)<textarea rows={10} value={json} onChange={(e) => setJson(e.target.value)} style={{ fontFamily: "monospace", fontSize: 13 }} /></label>
          <span className="soft small">Keep the same shape and order. The scoring code reads these by position.</span>
          <div className="seg" role="group" aria-label="Status" style={{ alignSelf: "flex-start" }}>{(["draft", "review", "published"] as const).map((s) => <button key={s} aria-pressed={st === s} onClick={() => setSt(s)}>{s}</button>)}</div>
          <button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} onClick={save}>Save mission</button>
          {msg && <span className="small" role="status" style={{ fontWeight: 600 }}>{msg}</span>}
        </>
      )}
    </div>
  );
}

const RULE_KEYS: [string, string][] = [["minStars", "Min stars"], ["challengePass", "Challenge pass (of 5)"], ["hintAfter", "Hint after tries"], ["showMeAfter", "Show me how after"]];

export function RulesForm({ code, rules }: { code: string; rules: Record<string, number> }) {
  const [r, setR] = useState(rules);
  const [msg, setMsg] = useState("");
  return (
    <div className="row" style={{ alignItems: "flex-end" }}>
      <strong style={{ minWidth: 48 }}>{code}</strong>
      {RULE_KEYS.map(([k, lb]) => <label key={k} className="fl" style={{ maxWidth: 150 }}>{lb}<input className="inp" type="number" min={0} max={k === "minStars" ? 3 : 10} value={r[k] ?? 0} onChange={(e) => setR({ ...r, [k]: Number(e.target.value) })} /></label>)}
      <button className="btn btn-secondary btn-sm" onClick={async () => { const x = await setSettingAction(`level.${code}.rules`, r); setMsg("error" in x ? x.error : "Saved."); }}>Save</button>
      {msg && <span className="small" role="status">{msg}</span>}
    </div>
  );
}
