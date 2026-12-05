"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateTemplateAction } from "../../actions/admin";

interface T { title: string; defaultName: string; goal: string; exampleInstructions: string; triggers: string[]; tip: string | null; tasks: string[]; status: "draft" | "published" }

export function TemplateForm({ kind, t }: { kind: string; t: T }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(t);
  const [m, setM] = useState("");
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <div className="row between">
        <strong style={{ fontSize: 17 }}>{t.title} <span className="soft small">({kind})</span></strong>
        <span className="row"><span className={`chip ${t.status === "published" ? "mint" : "line"}`}>{t.status}</span><button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)}>{open ? "Close" : "Edit"}</button></span>
      </div>
      {open && (
        <>
          <div className="row">
            <label className="fl">Title<input className="inp" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
            <label className="fl">Default name<input className="inp" value={f.defaultName} maxLength={16} onChange={(e) => setF({ ...f, defaultName: e.target.value })} /></label>
          </div>
          <label className="fl">Job (goal)<textarea rows={2} value={f.goal} onChange={(e) => setF({ ...f, goal: e.target.value })} /></label>
          <label className="fl">Example instructions ({"{biz}"} becomes the business name)<textarea rows={8} value={f.exampleInstructions} onChange={(e) => setF({ ...f, exampleInstructions: e.target.value })} /></label>
          <label className="fl">Triggers (one per line)<textarea rows={3} value={f.triggers.join("\n")} onChange={(e) => setF({ ...f, triggers: e.target.value.split("\n").filter((x) => x.trim()) })} /></label>
          <label className="fl">Tasks (one per line, in order)<textarea rows={4} value={f.tasks.join("\n")} onChange={(e) => setF({ ...f, tasks: e.target.value.split("\n").filter((x) => x.trim()) })} /></label>
          <span className="soft small">Practice customers are matched to tasks by position. Keep the order when you reword a task.</span>
          <label className="fl">Tip after a weak run<input className="inp" value={f.tip ?? ""} onChange={(e) => setF({ ...f, tip: e.target.value || null })} /></label>
          <div className="seg" role="group" aria-label="Status" style={{ alignSelf: "flex-start" }}>{(["draft", "published"] as const).map((s) => <button key={s} aria-pressed={f.status === s} onClick={() => setF({ ...f, status: s })}>{s}</button>)}</div>
          <button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} onClick={async () => { const r = await updateTemplateAction(kind, f); setM("error" in r ? r.error : "Saved."); if (!("error" in r)) router.refresh(); }}>Save template</button>
          {m && <span className="small" role="status" style={{ fontWeight: 600 }}>{m}</span>}
        </>
      )}
    </div>
  );
}
