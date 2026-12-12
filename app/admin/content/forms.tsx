"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { setLevelStatusAction, createLessonAction, deleteQuestionAction, rollbackLessonAction, removeLessonVideoAction, saveQuestionAction, setVideoAction, setVideoUnavailableAction, updateLessonAction } from "../../actions/admin";

const LABS = ["mission", "myths", "xray", "prompt", "hunt", "safe", "agent", "pickopp", "sim", "week"];
const Msg = ({ m }: { m: string }) => (m ? <span className="small" role="status" style={{ fontWeight: 600, color: m.startsWith("Saved") ? "var(--mint-ink)" : "var(--error)" }}>{m}</span> : null);
const useSave = () => {
  const router = useRouter();
  const [m, setM] = useState("");
  const save = async (p: Promise<{ ok: true } | { error: string }>) => { const r = await p; setM("error" in r ? r.error : "Saved."); if (!("error" in r)) router.refresh(); return !("error" in r); };
  return { m, save };
};
const toS = (v: string) => { const p = v.split(":").map((x) => +x || 0); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0]; };
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function LevelStatus({ code, status }: { code: string; status: string }) {
  const { m, save } = useSave();
  const live = status === "published";
  return (
    <span className="row">
      <span className={`chip ${live ? "mint" : "line"}`}>{live ? "Level published" : "Level coming soon"}</span>
      <button className="btn btn-ghost btn-sm" onClick={() => save(setLevelStatusAction(code, live ? "draft" : "published"))}>{live ? "Unpublish level" : "Publish level"}</button>
      <Msg m={m} />
    </span>
  );
}

/** The content team's brief for finding a creator video (admin only, never shown to learners). */
export function VideoBriefPanel({ brief }: { brief: { cover: string; length: string; search: string[] } | null }) {
  if (!brief) return <div className="card"><strong>Video brief</strong><p className="soft small">No brief for this lesson.</p></div>;
  return (
    <div className="card stack" style={{ gap: 8, background: "var(--sun-soft)", borderColor: "transparent" }}>
      <strong>Video brief: what to look for</strong>
      <span className="small"><strong>Must cover:</strong> {brief.cover}</span>
      <span className="small"><strong>Ideal length:</strong> {brief.length}</span>
      {brief.search.length > 0 && <span className="small"><strong>Search for:</strong> {brief.search.map((s) => `"${s}"`).join(", ")}</span>}
      <span className="soft small">Clear sound, simple English, a real demonstration; recent for tools, evergreen for ideas; African creators first where quality is equal.</span>
    </div>
  );
}

export function NewLesson({ level }: { level: string }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", mins: 12, lab: "prompt", module: "" });
  const { m, save } = useSave();
  if (!open) return <button className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => setOpen(true)}>Add a lesson</button>;
  return (
    <div className="stack" style={{ gap: 8, borderTop: "1px solid var(--line)", paddingTop: 10 }}>
      <label className="fl">Title<input className="inp" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      <div className="row"><label className="fl">Minutes<input className="inp" inputMode="numeric" value={f.mins} onChange={(e) => setF({ ...f, mins: +e.target.value || 0 })} /></label>
        <label className="fl">Lab<select className="inp" value={f.lab} onChange={(e) => setF({ ...f, lab: e.target.value })}>{LABS.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="fl">Module (optional)<input className="inp" value={f.module} onChange={(e) => setF({ ...f, module: e.target.value })} /></label></div>
      <div className="row"><button className="btn btn-primary btn-sm" onClick={async () => { if (await save(createLessonAction(level, { ...f, module: f.module || null, status: "draft" }))) setOpen(false); }}>Create as draft</button><button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button></div>
      <Msg m={m} />
    </div>
  );
}

export function LessonForm({ id, lesson }: { id: string; lesson: { title: string; mins: number; module: string | null; lab: string; status: string } }) {
  const [f, setF] = useState(lesson);
  const { m, save } = useSave();
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <strong>Lesson</strong>
      <label className="fl">Title<input className="inp" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      <div className="row">
        <label className="fl">Minutes<input className="inp" inputMode="numeric" value={f.mins} onChange={(e) => setF({ ...f, mins: +e.target.value || 0 })} /></label>
        <label className="fl">Lab<select className="inp" value={f.lab} onChange={(e) => setF({ ...f, lab: e.target.value })}>{LABS.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="fl">Module<input className="inp" value={f.module ?? ""} onChange={(e) => setF({ ...f, module: e.target.value || null })} /></label>
      </div>
      <div className="row">
        <span className="fl">Status</span>
        <div className="seg" role="group" aria-label="Status">{["draft", "review", "published"].map((s) => <button key={s} aria-pressed={f.status === s} onClick={() => setF({ ...f, status: s })}>{s}</button>)}</div>
      </div>
      <button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => save(updateLessonAction(id, f))}>Save lesson</button>
      <Msg m={m} />
    </div>
  );
}

const ROLES: Record<string, string> = {
  main: "Main video",
  second: "Second video (plays after the main one)",
  backup: "Backup for the main video",
  second_backup: "Backup for the second video",
};

type AdminVideo = { id: string; url: string | null; source: string; title: string | null; channel: string | null; unavailable: boolean; transcript: string | null; licence: { owner?: string; terms?: string } };

/**
 * One video of a lesson. Videos are embedded links (YouTube or a licensed link), never uploaded here.
 * Backups stay hidden from learners until the video they back up is marked unavailable.
 */
export function VideoForm({ id, role, video, segment }: { id: string; role?: string; video: AdminVideo | null; segment: { id?: string; startS: number; endS: number; note?: string | null } | null }) {
  const real = video && video.source !== "placeholder";
  const [f, setF] = useState({ role: role ?? "second", url: real ? video!.url ?? "" : "", source: real ? video!.source : "youtube", title: video?.title ?? "", channel: video?.channel ?? "", note: segment?.note ?? "", start: fmt(segment?.startS ?? 0), end: fmt(segment?.endS ?? 600), owner: video?.licence?.owner ?? "", terms: video?.licence?.terms ?? "", expires: "", transcript: video?.transcript ?? "" });
  const { m, save } = useSave();
  const adding = !role;
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <div className="row between">
        <strong>{adding ? "Add a second or backup video" : ROLES[role] ?? role}</strong>
        {real && video!.unavailable && <span className="chip coral">Marked unavailable</span>}
      </div>
      <span className="soft small">Paste a YouTube or licensed link; it is embedded, not uploaded. Set where this lesson&apos;s part starts and ends (minutes:seconds).</span>
      {adding && <label className="fl">Role<select className="inp" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{Object.entries(ROLES).filter(([k]) => k !== "main").map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>}
      <label className="fl">Video link<input className="inp" value={f.url} placeholder="https://www.youtube.com/watch?v=..." onChange={(e) => setF({ ...f, url: e.target.value })} /></label>
      <div className="row">
        <label className="fl">Title<input className="inp" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <label className="fl">Channel (shown to learners)<input className="inp" value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })} /></label>
      </div>
      <div className="row">
        <label className="fl">Source<select className="inp" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}><option value="youtube">YouTube</option><option value="licensed">Licensed link</option><option value="upload">Uploaded file link</option></select></label>
        <label className="fl">Starts at<input className="inp" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></label>
        <label className="fl">Ends at<input className="inp" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></label>
      </div>
      <label className="fl">Note under the video (optional: covers what the video misses)<textarea rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
      <div className="row">
        <label className="fl">Licence owner<input className="inp" value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })} /></label>
        <label className="fl">Licence ends (optional)<input className="inp" type="date" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} /></label>
      </div>
      <label className="fl">Licence terms<input className="inp" value={f.terms} onChange={(e) => setF({ ...f, terms: e.target.value })} /></label>
      <label className="fl">Transcript (used to write questions)<textarea rows={5} value={f.transcript} onChange={(e) => setF({ ...f, transcript: e.target.value })} /></label>
      <div className="row">
        <button className="btn btn-primary btn-sm" onClick={() => save(setVideoAction(id, { role: f.role, url: f.url, source: f.source, title: f.title || undefined, channel: f.channel || undefined, note: f.note || null, startS: toS(f.start), endS: toS(f.end), licence: { owner: f.owner || undefined, terms: f.terms || undefined }, expiresAt: f.expires || null, transcript: f.transcript || undefined }))}>Save video</button>
        {real && <button className="btn btn-ghost btn-sm" onClick={() => save(setVideoUnavailableAction(id, video!.id, !video!.unavailable))}>{video!.unavailable ? "Mark available again" : "Mark unavailable (use the backup)"}</button>}
        {real && role && role !== "main" && segment?.id && <button className="btn btn-ghost btn-sm" onClick={() => save(removeLessonVideoAction(id, segment.id!))}>Remove</button>}
      </div>
      <Msg m={m} />
    </div>
  );
}

interface Q { id?: string; text: string; options: string[]; answer: number; explanation: string; tsS: number; status: string }

export function QuestionForm({ lessonId, q, segment }: { lessonId: string; q?: Q; segment: { startS: number; endS: number } | null }) {
  const [f, setF] = useState<Q>(q ?? { text: "", options: ["", "", ""], answer: 0, explanation: "", tsS: segment ? Math.round((segment.startS + segment.endS) / 2) : 0, status: "draft" });
  const [ts, setTs] = useState(fmt(f.tsS));
  const { m, save } = useSave();
  return (
    <div className="card stack" style={{ gap: 8 }}>
      <strong>{q ? "Question" : "New question"}</strong>
      <label className="fl">Question<input className="inp" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></label>
      {f.options.map((o, i) => (
        <div key={i} className="row nowrap" style={{ gap: 8 }}>
          <input type="radio" name={`ans-${q?.id ?? "new"}`} checked={f.answer === i} onChange={() => setF({ ...f, answer: i })} aria-label={`Option ${i + 1} is the right answer`} />
          <input className="inp" value={o} placeholder={`Option ${i + 1}`} onChange={(e) => setF({ ...f, options: f.options.map((x, j) => (j === i ? e.target.value : x)) })} />
        </div>
      ))}
      <div className="row">{f.options.length < 5 && <button className="btn btn-ghost btn-sm" onClick={() => setF({ ...f, options: [...f.options, ""] })}>Add option</button>}{f.options.length > 2 && <button className="btn btn-ghost btn-sm" onClick={() => setF({ ...f, options: f.options.slice(0, -1), answer: Math.min(f.answer, f.options.length - 2) })}>Remove option</button>}</div>
      <label className="fl">Explanation (shown after a wrong answer)<input className="inp" value={f.explanation} onChange={(e) => setF({ ...f, explanation: e.target.value })} /></label>
      <div className="row">
        <label className="fl">From the video at (minutes:seconds)<input className="inp" value={ts} onChange={(e) => setTs(e.target.value)} /></label>
        <div className="seg" role="group" aria-label="Status">{["draft", "review", "published"].map((s) => <button key={s} aria-pressed={f.status === s} onClick={() => setF({ ...f, status: s })}>{s}</button>)}</div>
      </div>
      <div className="row">
        <button className="btn btn-primary btn-sm" onClick={() => save(saveQuestionAction(lessonId, { ...f, tsS: toS(ts) }, q?.id))}>Save question</button>
        {q?.id && <button className="btn btn-ghost btn-sm" style={{ color: "var(--error)" }} onClick={() => save(deleteQuestionAction(q.id!))}>Delete</button>}
      </div>
      <Msg m={m} />
    </div>
  );
}

export function Rollback({ auditId }: { auditId: string }) {
  const { m, save } = useSave();
  return <><button className="btn btn-ghost btn-sm" onClick={() => save(rollbackLessonAction(auditId))}>Restore this version</button><Msg m={m} /></>;
}
