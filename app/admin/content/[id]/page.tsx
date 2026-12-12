import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { getLessonAdmin } from "@mafoh/admin/api";
import { adminGate, when } from "../../ui";
import { LessonForm, QuestionForm, Rollback, VideoBriefPanel, VideoForm } from "../forms";

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  return adminGate(["content_admin"], "/admin/content", async (a) => {
    const d = await getLessonAdmin(a, id);
    if (!d) notFound();
    const seg = d.segment ? { startS: d.segment.startS, endS: d.segment.endS } : null;
    return (
      <>
        <Link className="btn btn-ghost btn-sm" href="/admin/content" style={{ alignSelf: "flex-start" }}>Back to lessons</Link>
        <h1 style={{ fontSize: 26 }}>{d.lesson.title}</h1>
        <div className="sim-grid">
          <div className="stack" style={{ gap: 14 }}>
            <LessonForm id={id} lesson={{ title: d.lesson.title, mins: d.lesson.mins, module: d.lesson.module, lab: d.lesson.lab, status: d.lesson.status }} />
            <div className="card stack" style={{ gap: 4 }}>
              <span className="row"><span className="chip lilac">{d.lesson.habit ?? "No habit"}</span><span className="soft small">Mission {d.lesson.missionId ?? "none"}</span></span>
              {d.lesson.outcome && <span className="small"><strong>Outcome:</strong> {d.lesson.outcome}</span>}
            </div>
            <VideoBriefPanel brief={d.lesson.videoBrief ?? null} />
            {(d.videos.some((x) => x.segment.role === "main") ? d.videos : [{ segment: { id: undefined, role: "main", startS: 0, endS: 600, note: null }, video: null }, ...d.videos]).map(({ segment: sg, video: v }) => (
              <VideoForm key={sg.id ?? "main"} id={id} role={sg.role} segment={{ id: sg.id, startS: sg.startS, endS: sg.endS, note: sg.note }}
                video={v ? { id: v.id, url: v.url, source: v.source, title: v.title, channel: v.channel, unavailable: v.unavailable, transcript: v.transcript, licence: v.licence as { owner?: string; terms?: string } } : null} />
            ))}
            <VideoForm id={id} video={null} segment={null} />
            <h2 style={{ fontSize: 20 }}>Questions from the video</h2>
            <p className="soft small">Each question must be answerable from this lesson&apos;s video and points to the moment it comes from.</p>
            {d.questions.map((q) => <QuestionForm key={q.id} lessonId={id} segment={seg} q={{ id: q.id, text: q.text, options: q.options, answer: q.answer, explanation: q.explanation, tsS: q.tsS, status: q.status }} />)}
            <QuestionForm lessonId={id} segment={seg} />
          </div>
          <div className="card stack" style={{ gap: 8 }}>
            <strong>History</strong>
            {d.history.length ? d.history.map((h) => (
              <div key={h.id} className="stack" style={{ gap: 2, borderBottom: "1px solid var(--line)", paddingBottom: 8 }}>
                <span className="small" style={{ fontWeight: 700 }}>{h.action} · {h.actorKind === "agent" ? "AI agent" : "person"}</span>
                <span className="soft small">{when(h.at)}</span>
                {h.before != null && h.action !== "video" && <Rollback auditId={h.id} />}
              </div>
            )) : <span className="soft small">No changes yet.</span>}
          </div>
        </div>
      </>
    );
  });
}

export default function LessonAdmin(props: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Skeleton />}><Inner {...props} /></Suspense>;
}
