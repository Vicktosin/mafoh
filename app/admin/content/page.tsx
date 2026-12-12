import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { listContent } from "@mafoh/admin/api";
import { adminGate } from "../ui";
import { LevelStatus, NewLesson } from "./forms";

const CHIP: Record<string, string> = { published: "mint", review: "sun", draft: "line" };

async function Inner() {
  return adminGate(["content_admin"], "/admin/content", async (a) => {
    const levels = await listContent(a);
    return (
      <>
        <h1 style={{ fontSize: 28 }}>Levels and lessons</h1>
        <p className="soft">Edit lessons, add YouTube videos (embedded, never uploaded) with the part to play, and write questions from the video. Learners only see published lessons.</p>
        {levels.map((l) => (
          <div key={l.id} className="card stack" style={{ gap: 6 }}>
            <div className="row between">
              <strong style={{ fontSize: 18 }}>Level {l.n}: {l.name} ({l.code})</strong>
              <span className="row"><span className="soft small">{l.lessons.length} lessons</span><LevelStatus code={l.code} status={l.status} /></span>
            </div>
            {l.status !== "published" && <span className="soft small">Learners see this level as &quot;Coming soon, included in your plan&quot; until you publish it.</span>}
            {l.lessons.map((x) => (
              <Link key={x.id} href={`/admin/content/${x.id}`} className="lrow" style={{ textDecoration: "none" }}>
                <span className="st">{x.order + 1}</span>
                <span className="t">{x.title}<span className="soft small" style={{ display: "block" }}>{x.mins} min · lab {x.lab} · {x.video === "placeholder" || !x.video ? "no video yet" : `video: ${x.video}`} · {x.questions} question{x.questions === 1 ? "" : "s"}</span></span>
                <span className={`chip ${CHIP[x.status] ?? "line"}`}>{x.status}</span>
              </Link>
            ))}
            <NewLesson level={l.code} />
          </div>
        ))}
      </>
    );
  });
}

export default function Content() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
