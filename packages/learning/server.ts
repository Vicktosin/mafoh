/** Learning module: roadmap, lessons, questions, progress, placement, challenges, certificates (spec 6). */
import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { getDb, schema } from "@mafoh/db/client";
import { FREE_LESSONS, type LevelCode } from "./content";

export async function roadmap(userId: string, paid: boolean) {
  const db = await getDb();
  const lv = await db.select().from(schema.levels).orderBy(asc(schema.levels.order));
  const ls = await db.select().from(schema.lessons).where(eq(schema.lessons.status, "published")).orderBy(asc(schema.lessons.order));
  const done = await db.select().from(schema.progress).where(and(eq(schema.progress.userId, userId), isNotNull(schema.progress.doneAt)));
  const certs = await db.select().from(schema.certificates).where(eq(schema.certificates.userId, userId));
  const doneSet = new Set(done.map((d) => d.lessonId));
  return lv.map((l) => {
    const lessons = ls.filter((x) => x.levelId === l.id).map((x, i) => ({
      id: x.id, i, title: x.title, mins: x.mins, module: x.module, lab: x.lab, labConfig: x.labConfig,
      done: doneSet.has(x.id), open: paid || (l.code === "L1" && i < FREE_LESSONS),
    }));
    const cert = certs.find((c) => c.levelCode === l.code);
    return { code: l.code as LevelCode, n: l.n, name: l.name, cert: l.cert, lessons, passed: !!cert, verifyCode: cert?.verifyCode ?? null };
  });
}

export async function lessonFor(userId: string, lessonId: string, paid: boolean) {
  const db = await getDb();
  const [l] = await db.select().from(schema.lessons).where(eq(schema.lessons.id, lessonId));
  if (!l) return null;
  const [lvl] = await db.select().from(schema.levels).where(eq(schema.levels.id, l.levelId));
  const open = paid || (lvl.code === "L1" && l.order < FREE_LESSONS);
  if (!open) return { locked: true as const, level: lvl.code };
  const segs = await db.select().from(schema.videoSegments).where(eq(schema.videoSegments.lessonId, l.id));
  const qs = await db.select({ id: schema.questions.id, text: schema.questions.text, options: schema.questions.options, tsS: schema.questions.tsS, segmentId: schema.questions.segmentId })
    .from(schema.questions).where(and(eq(schema.questions.lessonId, l.id), eq(schema.questions.status, "published")));
  const vids = segs.length ? await db.select().from(schema.videos).where(inArray(schema.videos.id, segs.map((s) => s.videoId))) : [];
  const [p] = await db.select().from(schema.progress).where(and(eq(schema.progress.userId, userId), eq(schema.progress.lessonId, l.id)));
  const siblings = await db.select({ id: schema.lessons.id, order: schema.lessons.order }).from(schema.lessons).where(eq(schema.lessons.levelId, l.levelId)).orderBy(asc(schema.lessons.order));
  return {
    locked: false as const,
    lesson: { id: l.id, title: l.title, mins: l.mins, lab: l.lab, labConfig: l.labConfig, order: l.order, module: l.module },
    level: { code: lvl.code as LevelCode, n: lvl.n, name: lvl.name, count: siblings.length },
    next: siblings.find((x) => x.order === l.order + 1)?.id ?? null,
    segments: segs.map((s) => ({ id: s.id, startS: s.startS, endS: s.endS, video: vids.find((v) => v.id === s.videoId) ? { source: vids.find((v) => v.id === s.videoId)!.source, url: vids.find((v) => v.id === s.videoId)!.url } : null })),
    questions: qs, // answers are never sent to the client
    progress: { step: p?.step ?? 0, videoPosS: p?.videoPosS ?? 0, done: !!p?.doneAt },
  };
}

export async function answerQuestion(userId: string, questionId: string, answer: number) {
  const db = await getDb();
  const [q] = await db.select().from(schema.questions).where(eq(schema.questions.id, questionId));
  if (!q) return null;
  const correct = q.answer === answer;
  await db.insert(schema.attempts).values({ userId, questionId, answer, correct });
  return { correct, explanation: q.explanation, tsS: q.tsS };
}

export async function saveProgress(userId: string, lessonId: string, p: { step?: number; videoPosS?: number; done?: boolean }) {
  const db = await getDb();
  await db.insert(schema.progress).values({ userId, lessonId, step: p.step ?? 0, videoPosS: p.videoPosS ?? 0, doneAt: p.done ? new Date() : null })
    .onConflictDoUpdate({ target: [schema.progress.userId, schema.progress.lessonId], set: { ...(p.step != null ? { step: p.step } : {}), ...(p.videoPosS != null ? { videoPosS: p.videoPosS } : {}), ...(p.done ? { doneAt: new Date() } : {}) } });
}

export async function savePlacement(userId: string, answers: unknown, recommended: LevelCode, chosen: LevelCode) {
  const db = await getDb();
  await db.insert(schema.placements).values({ userId, answers: answers as object, recommended, chosen })
    .onConflictDoUpdate({ target: schema.placements.userId, set: { answers: answers as object, recommended, chosen } });
}

export async function getPlacement(userId: string) {
  const db = await getDb();
  const [p] = await db.select().from(schema.placements).where(eq(schema.placements.userId, userId));
  return p ?? null;
}

export async function issueCertificate(userId: string, levelCode: LevelCode) {
  const db = await getDb();
  const [cur] = await db.select().from(schema.certificates).where(and(eq(schema.certificates.userId, userId), eq(schema.certificates.levelCode, levelCode)));
  if (cur) return cur;
  const [c] = await db.insert(schema.certificates).values({ userId, levelCode, verifyCode: randomBytes(5).toString("hex").toUpperCase() }).returning();
  return c;
}

export async function verifyCertificate(code: string) {
  const db = await getDb();
  const [c] = await db.select().from(schema.certificates).where(eq(schema.certificates.verifyCode, code));
  if (!c) return null;
  const [u] = await db.select({ name: schema.users.name }).from(schema.users).where(eq(schema.users.id, c.userId));
  const [l] = await db.select().from(schema.levels).where(eq(schema.levels.code, c.levelCode));
  return { name: u?.name ?? "Mafoh learner", level: l?.name ?? c.levelCode, n: l?.n ?? 0, cert: l?.cert ?? "", issuedAt: c.issuedAt };
}
