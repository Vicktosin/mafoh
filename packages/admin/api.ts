/**
 * Admin API (spec 13, 14.5). The dashboard (server actions) and the Admin MCP server both call these functions, so
 * they share one set of rules: role check, zod validation, audit entry with before and after.
 * The content agent role may create and edit DRAFTS only; it can never publish, see payments or learner data.
 */
import { and, asc, count, desc, eq, gte, ilike, inArray, or, sum } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@mafoh/db/client";
import { AdminError, type Actor, type AdminRole } from "./auth";
import { encrypt } from "./crypto";

const can = (a: Actor, roles: AdminRole[]) => { if (a.role !== "super_admin" && !roles.includes(a.role)) throw new AdminError(403, "Your role cannot do this."); };

export async function audit(a: Actor, action: string, entity: string, before: unknown, after: unknown) {
  const db = await getDb();
  await db.insert(schema.auditLog).values({ actorId: a.id, actorKind: a.kind, action, entity, before: (before ?? null) as object, after: (after ?? null) as object });
}

const Status = z.enum(["draft", "review", "published"]);
const statusFor = (a: Actor, s?: z.infer<typeof Status>) => (a.kind === "agent" ? "draft" : s ?? "draft");

/* ---------- content: levels, lessons, videos, segments, questions ---------- */
export async function listContent(a: Actor) {
  can(a, ["content_admin", "content_agent"]);
  const db = await getDb();
  const levels = await db.select().from(schema.levels).orderBy(asc(schema.levels.order));
  const lessons = await db.select().from(schema.lessons).orderBy(asc(schema.lessons.order));
  const qs = await db.select({ lessonId: schema.questions.lessonId, status: schema.questions.status }).from(schema.questions);
  const segs = await db.select({ lessonId: schema.videoSegments.lessonId, videoId: schema.videoSegments.videoId, role: schema.videoSegments.role }).from(schema.videoSegments);
  const vids = await db.select({ id: schema.videos.id, source: schema.videos.source, unavailable: schema.videos.unavailable }).from(schema.videos);
  return levels.map((l) => ({
    ...l,
    lessons: lessons.filter((x) => x.levelId === l.id).map((x) => {
      const seg = segs.find((s) => s.lessonId === x.id && s.role === "main");
      const v = vids.find((v) => v.id === seg?.videoId);
      return { ...x, questions: qs.filter((q) => q.lessonId === x.id).length, video: v ? (v.unavailable ? `${v.source} (unavailable)` : v.source) : null };
    }),
  }));
}

export async function getLessonAdmin(a: Actor, lessonId: string) {
  can(a, ["content_admin", "content_agent"]);
  const db = await getDb();
  const [lesson] = await db.select().from(schema.lessons).where(eq(schema.lessons.id, lessonId));
  if (!lesson) return null;
  const segments = await db.select().from(schema.videoSegments).where(eq(schema.videoSegments.lessonId, lessonId));
  const videos = segments.length ? await db.select().from(schema.videos).where(inArray(schema.videos.id, segments.map((s) => s.videoId))) : [];
  const questions = await db.select().from(schema.questions).where(eq(schema.questions.lessonId, lessonId));
  const history = await db.select().from(schema.auditLog).where(eq(schema.auditLog.entity, `lesson:${lessonId}`)).orderBy(desc(schema.auditLog.at)).limit(20);
  const order = ["main", "backup", "second", "second_backup"];
  const all = segments.map((s) => ({ segment: s, video: videos.find((v) => v.id === s.videoId) ?? null })).sort((x, y) => order.indexOf(x.segment.role) - order.indexOf(y.segment.role));
  const main = all.find((x) => x.segment.role === "main");
  return { lesson, segment: main?.segment ?? null, video: main?.video ?? null, videos: all, questions, history };
}

export const LessonInput = z.object({ title: z.string().trim().min(3).max(120), mins: z.number().int().min(1).max(120), module: z.string().max(60).nullable().optional(), lab: z.enum(["mission", "myths", "xray", "prompt", "hunt", "safe", "agent", "pickopp", "sim", "week"]), status: Status.optional() });

export async function createLesson(a: Actor, levelCode: string, raw: unknown) {
  can(a, ["content_admin", "content_agent"]);
  const p = LessonInput.parse(raw);
  const db = await getDb();
  const [lvl] = await db.select().from(schema.levels).where(eq(schema.levels.code, levelCode));
  if (!lvl) throw new AdminError(403, "Unknown level.");
  const [{ n }] = await db.select({ n: count() }).from(schema.lessons).where(eq(schema.lessons.levelId, lvl.id));
  const [row] = await db.insert(schema.lessons).values({ levelId: lvl.id, order: n, title: p.title, mins: p.mins, module: p.module ?? null, lab: p.lab, status: statusFor(a, p.status) }).returning();
  await audit(a, "create", `lesson:${row.id}`, null, row);
  return row;
}

export async function updateLesson(a: Actor, lessonId: string, raw: unknown) {
  can(a, ["content_admin", "content_agent"]);
  const p = LessonInput.partial().parse(raw);
  const db = await getDb();
  const [before] = await db.select().from(schema.lessons).where(eq(schema.lessons.id, lessonId));
  if (!before) throw new AdminError(403, "Unknown lesson.");
  if (a.kind === "agent" && before.status !== "draft") throw new AdminError(403, "Agents can only edit drafts.");
  const next = { ...p, ...(p.status ? { status: statusFor(a, p.status) } : {}), version: before.version + 1 };
  const [after] = await db.update(schema.lessons).set(next).where(eq(schema.lessons.id, lessonId)).returning();
  await audit(a, p.status && p.status !== before.status ? `status:${p.status}` : "update", `lesson:${lessonId}`, before, after);
  return after;
}

/** Roll back a lesson to the "before" of an audit entry (spec 13: version history and rollback). */
export async function rollbackLesson(a: Actor, auditId: string) {
  can(a, ["content_admin"]);
  const db = await getDb();
  const [e] = await db.select().from(schema.auditLog).where(eq(schema.auditLog.id, auditId));
  if (!e || !e.entity.startsWith("lesson:") || !e.before) throw new AdminError(403, "Nothing to roll back.");
  const b = e.before as { title: string; mins: number; module: string | null; lab: string; status: string };
  return updateLesson(a, e.entity.slice(7), { title: b.title, mins: b.mins, module: b.module, lab: b.lab as never, status: b.status as never });
}

/** Publish or unpublish a whole level (for example Level 4 when its content is ready). */
export async function setLevelStatus(a: Actor, code: string, status: "draft" | "published") {
  can(a, ["content_admin"]);
  const s = z.enum(["draft", "published"]).parse(status);
  const db = await getDb();
  const [before] = await db.select().from(schema.levels).where(eq(schema.levels.code, code));
  if (!before) throw new AdminError(403, "Unknown level.");
  if (s === "published") {
    const ls = await db.select().from(schema.lessons).where(eq(schema.lessons.levelId, before.id));
    if (!ls.some((l) => l.status === "published")) throw new AdminError(403, "Publish at least one lesson in this level first.");
  }
  await db.update(schema.levels).set({ status: s }).where(eq(schema.levels.id, before.id));
  await audit(a, `status:${s}`, `level:${code}`, { status: before.status }, { status: s });
}

export const VideoInput = z.object({
  url: z.string().url().max(500), source: z.enum(["youtube", "licensed", "upload"]),
  startS: z.number().int().min(0).max(36_000), endS: z.number().int().min(1).max(36_000),
  licence: z.object({ owner: z.string().max(120).optional(), terms: z.string().max(500).optional() }).optional(),
  expiresAt: z.string().date().nullable().optional(), transcript: z.string().max(100_000).optional(),
  role: z.enum(["main", "second", "backup", "second_backup"]).optional(),
  title: z.string().max(200).optional(), channel: z.string().max(120).optional(), note: z.string().max(1000).nullable().optional(),
}).refine((v) => v.endS > v.startS, { message: "The segment must end after it starts." });

/** Add a video by link and set the lesson's segment (start and end) for a role: main (default), second, backup or second_backup. */
export async function setLessonVideo(a: Actor, lessonId: string, raw: unknown) {
  can(a, ["content_admin", "content_agent"]);
  const p = VideoInput.parse(raw);
  const db = await getDb();
  if (a.kind === "agent") {
    const [l] = await db.select({ status: schema.lessons.status }).from(schema.lessons).where(eq(schema.lessons.id, lessonId));
    if (l?.status !== "draft") throw new AdminError(403, "Agents can only change videos on draft lessons.");
  }
  const role = p.role ?? "main";
  const [video] = await db.insert(schema.videos).values({ source: p.source, url: p.url, title: p.title || null, channel: p.channel || null, licence: p.licence ?? {}, expiresAt: p.expiresAt ? new Date(p.expiresAt) : null, transcript: p.transcript ?? null }).returning();
  const [cur] = await db.select().from(schema.videoSegments).where(and(eq(schema.videoSegments.lessonId, lessonId), eq(schema.videoSegments.role, role)));
  const fields = { videoId: video.id, startS: p.startS, endS: p.endS, ...(p.note !== undefined ? { note: p.note || null } : {}) };
  const seg = cur
    ? (await db.update(schema.videoSegments).set(fields).where(eq(schema.videoSegments.id, cur.id)).returning())[0]
    : (await db.insert(schema.videoSegments).values({ lessonId, role, ...fields }).returning())[0];
  await audit(a, "video", `lesson:${lessonId}`, cur ?? null, { video, seg });
  return { video, seg };
}

/** Mark a video unavailable (removed, blocked, licence ended) so its lesson plays the backup, or available again. */
export async function setVideoUnavailable(a: Actor, lessonId: string, videoId: string, unavailable: boolean) {
  can(a, ["content_admin"]);
  const db = await getDb();
  const [seg] = await db.select().from(schema.videoSegments).where(and(eq(schema.videoSegments.lessonId, lessonId), eq(schema.videoSegments.videoId, videoId)));
  if (!seg) throw new AdminError(403, "That video is not part of this lesson.");
  const [before] = await db.select().from(schema.videos).where(eq(schema.videos.id, videoId));
  await db.update(schema.videos).set({ unavailable }).where(eq(schema.videos.id, videoId));
  await audit(a, "video", `lesson:${lessonId}`, { videoId, unavailable: before?.unavailable ?? false }, { videoId, unavailable });
}

/** Remove a second or backup video from a lesson. The main video is replaced, never removed. */
export async function removeLessonVideo(a: Actor, lessonId: string, segmentId: string) {
  can(a, ["content_admin"]);
  const db = await getDb();
  const [seg] = await db.select().from(schema.videoSegments).where(and(eq(schema.videoSegments.id, segmentId), eq(schema.videoSegments.lessonId, lessonId)));
  if (!seg) throw new AdminError(403, "Unknown video.");
  if (seg.role === "main") throw new AdminError(403, "Replace the main video instead of removing it.");
  await db.update(schema.questions).set({ segmentId: null }).where(eq(schema.questions.segmentId, seg.id));
  await db.delete(schema.videoSegments).where(eq(schema.videoSegments.id, seg.id));
  await audit(a, "video", `lesson:${lessonId}`, seg, null);
}

export const QuestionInput = z.object({
  text: z.string().trim().min(5).max(300), options: z.array(z.string().trim().min(1).max(160)).min(2).max(5),
  answer: z.number().int().min(0).max(4), explanation: z.string().trim().min(5).max(400), tsS: z.number().int().min(0).max(36_000), status: Status.optional(),
}).refine((q) => q.answer < q.options.length, { message: "The answer must be one of the options." });

/** Questions must come from the video: the timestamp must sit inside the lesson's segment (spec 6.1). */
export async function saveQuestion(a: Actor, lessonId: string, raw: unknown, questionId?: string) {
  can(a, ["content_admin", "content_agent"]);
  const p = QuestionInput.parse(raw);
  const db = await getDb();
  const [seg] = await db.select().from(schema.videoSegments).where(and(eq(schema.videoSegments.lessonId, lessonId), eq(schema.videoSegments.role, "main")));
  if (!seg) throw new AdminError(403, "Add the lesson's video segment first.");
  if (p.tsS < seg.startS || p.tsS > seg.endS) throw new AdminError(403, `The timestamp must be inside the segment (${seg.startS}s to ${seg.endS}s).`);
  const values = { lessonId, segmentId: seg.id, text: p.text, options: p.options, answer: p.answer, explanation: p.explanation, tsS: p.tsS, status: statusFor(a, p.status) };
  if (questionId) {
    const [before] = await db.select().from(schema.questions).where(eq(schema.questions.id, questionId));
    if (a.kind === "agent" && before?.status !== "draft") throw new AdminError(403, "Agents can only edit drafts.");
    const [after] = await db.update(schema.questions).set(values).where(eq(schema.questions.id, questionId)).returning();
    await audit(a, "update", `question:${questionId}`, before, after);
    return after;
  }
  const [row] = await db.insert(schema.questions).values(values).returning();
  await audit(a, "create", `question:${row.id}`, null, row);
  return row;
}

export async function deleteQuestion(a: Actor, questionId: string) {
  can(a, ["content_admin"]);
  const db = await getDb();
  const [before] = await db.delete(schema.questions).where(eq(schema.questions.id, questionId)).returning();
  await audit(a, "delete", `question:${questionId}`, before, null);
}

/* ---------- agent templates and tasks ---------- */
export async function listTemplates(a: Actor) {
  can(a, ["content_admin"]);
  const db = await getDb();
  const t = await db.select().from(schema.agentTemplates);
  const tasks = await db.select().from(schema.tasks).orderBy(asc(schema.tasks.order));
  return t.map((x) => ({ ...x, tasks: tasks.filter((k) => k.agentKind === x.kind) }));
}

export const TemplateInput = z.object({
  title: z.string().min(3).max(80), defaultName: z.string().min(1).max(16), goal: z.string().min(10).max(300),
  exampleInstructions: z.string().min(20).max(4000), triggers: z.array(z.string().min(2).max(80)).min(1).max(6),
  tip: z.string().max(300).nullable(), tasks: z.array(z.string().min(3).max(120)).min(1).max(8), status: z.enum(["draft", "published"]),
});

export async function updateTemplate(a: Actor, kind: string, raw: unknown) {
  can(a, ["content_admin"]);
  const p = TemplateInput.parse(raw);
  const db = await getDb();
  const [before] = await db.select().from(schema.agentTemplates).where(eq(schema.agentTemplates.kind, kind));
  if (!before) throw new AdminError(403, "Unknown agent.");
  const [after] = await db.update(schema.agentTemplates).set({ title: p.title, defaultName: p.defaultName, goal: p.goal, exampleInstructions: p.exampleInstructions, triggers: p.triggers, tip: p.tip, status: p.status }).where(eq(schema.agentTemplates.kind, kind)).returning();
  await db.delete(schema.tasks).where(eq(schema.tasks.agentKind, kind));
  await db.insert(schema.tasks).values(p.tasks.map((label, order) => ({ agentKind: kind, label, order })));
  await audit(a, "update", `agent_template:${kind}`, before, { ...after, tasks: p.tasks });
  return after;
}

/* ---------- settings, flags, prices, API connections ---------- */
export async function listSettings(a: Actor) {
  can(a, []);
  const db = await getDb();
  const [settings, flags, prices, keys] = await Promise.all([db.select().from(schema.settings), db.select().from(schema.featureFlags), db.select().from(schema.prices), db.select({ key: schema.apiConnections.key, updatedAt: schema.apiConnections.updatedAt }).from(schema.apiConnections)]);
  return { settings, flags, prices, keys };
}

export async function setSetting(a: Actor, key: string, value: unknown) {
  can(a, []);
  const k = z.string().regex(/^[a-z0-9_.]{3,60}$/).parse(key);
  const db = await getDb();
  const [before] = await db.select().from(schema.settings).where(eq(schema.settings.key, k));
  if (!before) throw new AdminError(403, "Unknown setting.");
  if (typeof before.value !== typeof value || Array.isArray(before.value) !== Array.isArray(value)) throw new AdminError(403, "That value has the wrong type for this setting.");
  await db.update(schema.settings).set({ value: value as object }).where(eq(schema.settings.key, k));
  await audit(a, "setting", `setting:${k}`, before.value, value);
}

export async function setFlag(a: Actor, key: string, on: boolean) {
  can(a, []);
  const db = await getDb();
  const [before] = await db.select().from(schema.featureFlags).where(eq(schema.featureFlags.key, key));
  if (!before) throw new AdminError(403, "Unknown flag.");
  await db.update(schema.featureFlags).set({ value: on }).where(eq(schema.featureFlags.key, key));
  await audit(a, "flag", `flag:${key}`, before.value, on);
}

const PriceExtra = z.object({
  listKobo: z.number().int().min(10_000).max(100_000_000).nullable().optional(),
  amountUsdCents: z.number().int().min(100).max(10_000_000).nullable().optional(),
  listUsdCents: z.number().int().min(100).max(10_000_000).nullable().optional(),
});

/**
 * Set a product's price. Naira is required; the "was" price and the US dollar prices are optional
 * (null clears them; a product with no dollar price is sold only in naira).
 */
export async function setPrice(a: Actor, product: string, amountKobo: number, active: boolean, extra: unknown = {}) {
  can(a, []);
  const amt = z.number().int().min(10_000).max(100_000_000).parse(amountKobo);
  const x = PriceExtra.parse(extra);
  if (x.listKobo != null && x.listKobo < amt) throw new AdminError(403, "The \"was\" price in naira must be higher than the price.");
  if (x.listUsdCents != null && (x.amountUsdCents == null || x.listUsdCents < x.amountUsdCents)) throw new AdminError(403, "The \"was\" price in dollars needs a dollar price below it.");
  const db = await getDb();
  const [before] = await db.select().from(schema.prices).where(eq(schema.prices.product, product));
  if (!before) throw new AdminError(403, "Unknown product.");
  const next = { amountKobo: amt, active, ...x };
  await db.update(schema.prices).set(next).where(eq(schema.prices.product, product));
  await audit(a, "price", `price:${product}`, before, next);
}

/** API keys are stored encrypted; the audit log records that a key changed, never the key. */
export async function setApiKey(a: Actor, key: string, value: string) {
  can(a, []);
  // Only the AI provider key is read from admin today; Paystack and SMS keys are environment variables.
  const k = z.enum(["anthropic"]).parse(key);
  const v = z.string().min(10).max(400).parse(value.trim());
  const db = await getDb();
  await db.insert(schema.apiConnections).values({ key: k, valueEnc: encrypt(v) }).onConflictDoUpdate({ target: schema.apiConnections.key, set: { valueEnc: encrypt(v), updatedAt: new Date() } });
  await audit(a, "api_key", `api:${k}`, null, { changed: true, last4: v.slice(-4) });
}

/* ---------- learners, payments (support), overview (analyst) ---------- */
export async function searchLearners(a: Actor, q: string) {
  can(a, ["support_admin"]);
  const db = await getDb();
  const term = `%${q.trim().slice(0, 40)}%`;
  return db.select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, phone: schema.users.phone, role: schema.users.role, createdAt: schema.users.createdAt })
    .from(schema.users).where(q.trim() ? or(ilike(schema.users.name, term), ilike(schema.users.email, term), ilike(schema.users.phone, term)) : undefined).orderBy(desc(schema.users.createdAt)).limit(50);
}

/** Learner detail. Business data stays hidden (spec 13): only counts are shown. */
export async function learnerDetail(a: Actor, userId: string) {
  can(a, ["support_admin"]);
  const db = await getDb();
  const [u] = await db.select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, phone: schema.users.phone, role: schema.users.role, createdAt: schema.users.createdAt, deletedAt: schema.users.deletedAt }).from(schema.users).where(eq(schema.users.id, userId));
  if (!u) return null;
  const [done] = await db.select({ n: count() }).from(schema.progress).where(eq(schema.progress.userId, userId));
  const certs = await db.select().from(schema.certificates).where(eq(schema.certificates.userId, userId));
  const pays = await db.select().from(schema.payments).where(eq(schema.payments.userId, userId)).orderBy(desc(schema.payments.createdAt));
  const ents = await db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, userId));
  const [runs] = await db.select({ n: count() }).from(schema.runs).where(eq(schema.runs.userId, userId));
  await audit(a, "view", `learner:${userId}`, null, null);
  return { user: u, lessonsTouched: done.n, certs, payments: pays.map((p) => ({ reference: p.reference, product: p.product, amountKobo: p.amountKobo, currency: p.currency, status: p.status, createdAt: p.createdAt })), entitlements: ents, runs: runs.n };
}

/** Fix access: grant the Business plan by hand (for example after a bank transfer outside Paystack). Audited. */
export async function grantAccess(a: Actor, userId: string, reason: string) {
  can(a, ["support_admin"]);
  const r = z.string().trim().min(5).max(200).parse(reason);
  const db = await getDb();
  const source = `manual:${crypto.randomUUID()}`;
  await db.insert(schema.entitlements).values({ userId, product: "biz", sourcePayment: source });
  await audit(a, "grant_access", `learner:${userId}`, null, { product: "biz", reason: r, source });
}

export async function setRole(a: Actor, userId: string, role: string) {
  can(a, []);
  const r = z.enum(["learner", "super_admin", "content_admin", "support_admin", "analyst"]).parse(role);
  const db = await getDb();
  const [before] = await db.select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, userId));
  await db.update(schema.users).set({ role: r }).where(eq(schema.users.id, userId));
  await audit(a, "role", `learner:${userId}`, before, { role: r });
}

export async function overview(a: Actor) {
  can(a, ["analyst", "support_admin", "content_admin"]);
  const db = await getDb();
  const day = new Date(Date.now() - 86_400_000), week = new Date(Date.now() - 7 * 86_400_000);
  const one = async (q: Promise<{ n: number | string | null }[]>) => Number((await q)[0]?.n ?? 0);
  const [checkups, completed, signups, paid, revenue, runsWeek, aiToday, aiWeek, guardBlocks] = await Promise.all([
    one(db.select({ n: count() }).from(schema.checkups)),
    one(db.select({ n: count() }).from(schema.checkups).where(gte(schema.checkups.completedAt, new Date(0)))),
    one(db.select({ n: count() }).from(schema.users).where(eq(schema.users.role, "learner"))),
    one(db.select({ n: count() }).from(schema.payments).where(eq(schema.payments.status, "success"))),
    one(db.select({ n: sum(schema.payments.amountKobo) }).from(schema.payments).where(and(eq(schema.payments.status, "success"), eq(schema.payments.currency, "NGN")))),
    one(db.select({ n: count() }).from(schema.runs).where(gte(schema.runs.startedAt, week))),
    one(db.select({ n: sum(schema.aiCalls.costKobo) }).from(schema.aiCalls).where(gte(schema.aiCalls.createdAt, day))),
    one(db.select({ n: sum(schema.aiCalls.costKobo) }).from(schema.aiCalls).where(gte(schema.aiCalls.createdAt, week))),
    one(db.select({ n: count() }).from(schema.guardChecks).where(and(eq(schema.guardChecks.verdict, "block"), gte(schema.guardChecks.at, week)))),
  ]);
  const aiErrors = await one(db.select({ n: count() }).from(schema.aiCalls).where(and(eq(schema.aiCalls.ok, false), gte(schema.aiCalls.createdAt, week))));
  const revenueUsdCents = await one(db.select({ n: sum(schema.payments.amountKobo) }).from(schema.payments).where(and(eq(schema.payments.status, "success"), eq(schema.payments.currency, "USD"))));
  return { checkups, completed, signups, paid, revenueKobo: revenue, revenueUsdCents, conversion: completed ? Math.round((paid / completed) * 1000) / 10 : 0, runsWeek, aiTodayKobo: aiToday, aiWeekKobo: aiWeek, aiErrors, guardBlocks };
}

export async function auditLogPage(a: Actor, page = 0) {
  can(a, []);
  const db = await getDb();
  return db.select().from(schema.auditLog).orderBy(desc(schema.auditLog.at)).limit(50).offset(page * 50);
}

/* ---------- missions (phase 2) and per-level pass rules ---------- */
export async function listMissions(a: Actor) {
  can(a, ["content_admin"]);
  const db = await getDb();
  const rows = await db.select().from(schema.missions).orderBy(asc(schema.missions.id));
  const rules = await db.select().from(schema.settings).where(ilike(schema.settings.key, "level.%.rules"));
  return { missions: rows, rules: Object.fromEntries(rules.map((r) => [r.key, r.value])) };
}

const Th = z.tuple([z.number().int().min(0).max(20), z.number().int().min(0).max(20), z.number().int().min(0).max(20)]).refine(([a, b, c]) => a <= b && b <= c, "Stars must go up: 1 star, then 2, then 3.");
export const MissionInput = z.object({
  title: z.string().min(3).max(80), goal: z.string().min(10).max(400), steps: z.array(z.string().min(2).max(160)).min(1).max(8),
  success: z.object({ text: z.string().min(3).max(120), total: z.number().int().min(1).max(20), th: Th }),
  hint: z.string().min(5).max(400), showMe: z.object({ steps: z.array(z.string().min(2).max(200)).min(1).max(8), example: z.string().max(400).optional() }),
  responses: z.record(z.string(), z.unknown()), status: Status.optional(),
});

export async function updateMission(a: Actor, id: string, raw: unknown) {
  can(a, ["content_admin"]);
  const p = MissionInput.parse(raw);
  const db = await getDb();
  const [before] = await db.select().from(schema.missions).where(eq(schema.missions.id, id));
  if (!before) throw new AdminError(403, "Unknown mission.");
  // The content agent works on drafts only: a published mission is what learners are playing right now.
  if (a.kind === "agent" && before.status === "published") throw new AdminError(403, "The content agent can only edit draft missions.");
  const { status, ...rest } = p;
  const config = { ...(before.config as Record<string, unknown>), ...rest };
  const [after] = await db.update(schema.missions).set({ title: p.title, config, version: before.version + 1, status: statusFor(a, status ?? (before.status as z.infer<typeof Status>)) }).where(eq(schema.missions.id, id)).returning();
  await audit(a, "update", `mission:${id}`, before, after);
  return after;
}
