/** Learning module: roadmap, lessons, questions, progress, placement, challenges, certificates (spec 6). */
import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { getDb, schema } from "@mafoh/db/client";
import { playableSegments } from "./playable";
import { FREE_LESSONS, PASS_MARK, challengeLessonIndexes, type LevelCode } from "./content";

/** Levels the learner has paid for: true for all, or a list of level codes (see billing levelAccess). */
export type Access = true | readonly string[];
const can = (a: Access, code: string) => a === true || a.includes(code);

export async function roadmap(userId: string, access: Access) {
  const db = await getDb();
  const lv = await db.select().from(schema.levels).orderBy(asc(schema.levels.order));
  const ls = await db.select().from(schema.lessons).where(eq(schema.lessons.status, "published")).orderBy(asc(schema.lessons.order));
  const done = await db.select().from(schema.progress).where(and(eq(schema.progress.userId, userId), isNotNull(schema.progress.doneAt)));
  const certs = await db.select().from(schema.certificates).where(eq(schema.certificates.userId, userId));
  const doneSet = new Set(done.map((d) => d.lessonId));
  return lv.map((l) => {
    const comingSoon = l.status !== "published";
    const lessons = comingSoon ? [] : ls.filter((x) => x.levelId === l.id).map((x, i) => ({
      id: x.id, i, title: x.title, mins: x.mins, module: x.module, lab: x.lab, labConfig: x.labConfig,
      habit: x.habit, outcome: x.outcome, missionId: x.missionId,
      done: doneSet.has(x.id), open: can(access, l.code) || (l.code === "L1" && i < FREE_LESSONS),
    }));
    const cert = certs.find((c) => c.levelCode === l.code);
    return { code: l.code as LevelCode, n: l.n, name: l.name, cert: l.cert, lessons, comingSoon, passed: !!cert, verifyCode: cert?.verifyCode ?? null };
  });
}

export async function lessonFor(userId: string, lessonId: string, access: Access) {
  const db = await getDb();
  const [l] = await db.select().from(schema.lessons).where(eq(schema.lessons.id, lessonId));
  if (!l || l.status !== "published") return null;
  const [lvl] = await db.select().from(schema.levels).where(eq(schema.levels.id, l.levelId));
  if (!lvl || lvl.status !== "published") return null;
  const open = can(access, lvl.code) || (lvl.code === "L1" && l.order < FREE_LESSONS);
  if (!open) return { locked: true as const, level: lvl.code };
  const segs = await db.select().from(schema.videoSegments).where(eq(schema.videoSegments.lessonId, l.id));
  const qs = await db.select({ id: schema.questions.id, text: schema.questions.text, options: schema.questions.options, tsS: schema.questions.tsS, segmentId: schema.questions.segmentId })
    .from(schema.questions).where(and(eq(schema.questions.lessonId, l.id), eq(schema.questions.status, "published")));
  const vids = segs.length ? await db.select().from(schema.videos).where(inArray(schema.videos.id, segs.map((s) => s.videoId))) : [];
  const [p] = await db.select().from(schema.progress).where(and(eq(schema.progress.userId, userId), eq(schema.progress.lessonId, l.id)));
  const siblings = await db.select({ id: schema.lessons.id, order: schema.lessons.order }).from(schema.lessons).where(and(eq(schema.lessons.levelId, l.levelId), eq(schema.lessons.status, "published"))).orderBy(asc(schema.lessons.order));
  return {
    locked: false as const,
    lesson: { id: l.id, title: l.title, mins: l.mins, lab: l.lab, labConfig: l.labConfig, order: l.order, module: l.module, habit: l.habit, outcome: l.outcome, missionId: l.missionId },
    level: { code: lvl.code as LevelCode, n: lvl.n, name: lvl.name, count: siblings.length },
    next: siblings.find((x) => x.order === l.order + 1)?.id ?? null,
    segments: playableSegments(segs, vids),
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

async function levelLessons(code: LevelCode) {
  const db = await getDb();
  const [lvl] = await db.select().from(schema.levels).where(eq(schema.levels.code, code));
  if (!lvl) return null;
  const ls = await db.select().from(schema.lessons).where(and(eq(schema.lessons.levelId, lvl.id), eq(schema.lessons.status, "published"))).orderBy(asc(schema.lessons.order));
  return { lvl, ls };
}

/**
 * Level pass rule (phase 2, part 3): every mission in the level has at least `minStars` AND the level challenge was
 * passed with at least `challengePass` of 5. Both numbers are per-level admin settings. Issues the certificate.
 */
export async function levelGate(userId: string, code: LevelCode) {
  const { levelRules, progressOf } = await import("@mafoh/missions/server");
  const rules = await levelRules(code);
  const L = await levelLessons(code);
  if (!L || L.lvl.status !== "published") return { passed: false, missionsLeft: [] as string[], challengeOk: false, verifyCode: null };
  const ids = L.ls.map((l) => l.missionId).filter((x): x is string => !!x);
  const prog = await progressOf(userId, ids);
  const missionsLeft = ids.filter((id) => (prog.find((p) => p.missionId === id)?.best ?? 0) < rules.minStars);
  const db = await getDb();
  const tries = await db.select({ score: schema.attempts.score }).from(schema.attempts).where(and(eq(schema.attempts.userId, userId), eq(schema.attempts.challengeLevel, code)));
  const challengeOk = tries.some((t) => (t.score ?? 0) >= rules.challengePass);
  if (missionsLeft.length || !challengeOk) return { passed: false, missionsLeft, challengeOk, verifyCode: null };
  const cert = await issueCertificate(userId, code);
  return { passed: true, missionsLeft, challengeOk, verifyCode: cert.verifyCode };
}

async function retryWaitLeft(userId: string, code: LevelCode) {
  const db = await getDb();
  const { levelRules } = await import("@mafoh/missions/server");
  const mins = (await levelRules(code)).challengeWaitMinutes ?? 10;
  const last = await db.select().from(schema.attempts).where(and(eq(schema.attempts.userId, userId), eq(schema.attempts.challengeLevel, code))).orderBy(desc(schema.attempts.createdAt)).limit(1);
  if (!last[0] || last[0].correct) return 0;
  return Math.max(0, last[0].createdAt.getTime() + mins * 60_000 - Date.now());
}

/** Challenge questions (answers hidden). Opens when every lesson in the level is done (spec 6.2). */
export async function challengeFor(userId: string, code: LevelCode, access: Access) {
  const L = await levelLessons(code);
  if (!L) return { error: "Unknown level." };
  if (!can(access, code) && code !== "L1") return { error: "locked" as const };
  const db = await getDb();
  const done = await db.select().from(schema.progress).where(and(eq(schema.progress.userId, userId), isNotNull(schema.progress.doneAt)));
  const doneSet = new Set(done.map((d) => d.lessonId));
  if (!L.ls.every((l) => doneSet.has(l.id))) return { error: "lessons" as const };
  const waitMs = await retryWaitLeft(userId, code);
  if (waitMs > 0) return { error: "wait" as const, waitMs };
  const picks = challengeLessonIndexes(L.ls.length).map((i) => L.ls[i]);
  const qs = await db.select().from(schema.questions).where(and(inArray(schema.questions.lessonId, picks.map((p) => p.id)), eq(schema.questions.status, "published")));
  const chosen = picks.map((p) => qs.find((q) => q.lessonId === p.id)).filter((q): q is NonNullable<typeof q> => !!q);
  return { level: { code, n: L.lvl.n, name: L.lvl.name }, questions: chosen.map((q, j) => ({ id: q.id, text: q.text, options: q.options.map((o, k) => ({ k, o })).sort((a, b) => ((a.k + j + 1) % q.options.length) - ((b.k + j + 1) % q.options.length)) })) };
}

export async function submitChallenge(userId: string, code: LevelCode, answers: { id: string; a: number }[], access: Access) {
  const open = await challengeFor(userId, code, access);
  if ("error" in open) return open;
  const db = await getDb();
  const ids = open.questions.map((q) => q.id);
  const qs = await db.select().from(schema.questions).where(inArray(schema.questions.id, ids));
  const score = ids.filter((id) => { const q = qs.find((x) => x.id === id); const a = answers.find((x) => x.id === id); return q && a && q.answer === a.a; }).length;
  const { levelRules } = await import("@mafoh/missions/server");
  const need = (await levelRules(code)).challengePass ?? PASS_MARK;
  const pass = score >= need;
  await db.insert(schema.attempts).values({ userId, challengeLevel: code, answer: answers, correct: pass, score });
  const gate = pass ? await levelGate(userId, code) : null;
  return { score, total: ids.length, pass, need, verifyCode: gate?.verifyCode ?? null, missionsLeft: gate?.missionsLeft ?? [] };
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
