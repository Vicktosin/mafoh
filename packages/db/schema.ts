/**
 * Database schema (spec 14.3). Each module owns its tables (see comments); modules must not
 * query another module's tables directly.
 */
import { pgTable, text, integer, bigint, boolean, timestamp, jsonb, primaryKey, index, uniqueIndex, real } from "drizzle-orm/pg-core";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const created = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

/* ---------- identity ---------- */
export const users = pgTable("users", {
  id: id(),
  phone: text("phone").unique(),
  email: text("email").unique(),
  name: text("name"),
  role: text("role").notNull().default("learner"), // learner | super_admin | content_admin | support_admin | analyst | content_agent
  mode: text("mode").notNull().default("business"),
  totpSecretEnc: text("totp_secret_enc"),
  refCode: text("ref_code").unique().$defaultFn(() => Math.random().toString(36).slice(2, 8)),
  goal: text("goal"),
  locale: text("locale").notNull().default("en-NG"),
  prefs: jsonb("prefs").$type<{ theme?: "light" | "dark"; lowdata?: boolean; sound?: boolean; notif?: boolean; cheers?: boolean }>().notNull().default({}),
  createdAt: created(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const consents = pgTable("consents", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // terms | data_processing | marketing_whatsapp | marketing_sms
  version: text("version").notNull(),
  givenAt: created(),
  withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
});

export const otpCodes = pgTable("otp_codes", {
  id: id(),
  phone: text("phone").notNull(),
  codeHash: text("code_hash").notNull(),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: created(),
}, (t) => [index("otp_phone_idx").on(t.phone)]);

export const waitlist = pgTable("waitlist", {
  id: id(),
  contact: text("contact").notNull(),
  goal: text("goal"),
  note: text("note"),
  consent: boolean("consent").notNull(),
  createdAt: created(),
});

/* ---------- funnel ---------- */
export const checkups = pgTable("checkups", {
  id: id(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  anonId: text("anon_id"),
  answers: jsonb("answers").$type<Record<string, unknown>>().notNull().default({}),
  questionVersion: integer("question_version").notNull(),
  utm: jsonb("utm").$type<Record<string, string>>().notNull().default({}),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: created(),
}, (t) => [index("checkups_anon_idx").on(t.anonId), index("checkups_user_idx").on(t.userId)]);

export const businessMaps = pgTable("business_maps", {
  id: id(),
  checkupId: text("checkup_id").notNull().references(() => checkups.id, { onDelete: "cascade" }),
  parts: jsonb("parts").notNull(),
  biggestPart: text("biggest_part").notNull(),
  problemText: text("problem_text").notNull(),
  createdAt: created(),
});

export const opportunities = pgTable("opportunities", {
  id: id(),
  mapId: text("map_id").notNull().references(() => businessMaps.id, { onDelete: "cascade" }),
  part: text("part").notNull(),
  agentKind: text("agent_kind").notNull(),
  impact: text("impact").notNull(),
  effort: text("effort").notNull(),
  rank: integer("rank").notNull(),
});

export const imaginedAgents = pgTable("imagined_agents", {
  id: id(),
  checkupId: text("checkup_id").references(() => checkups.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  jobs: jsonb("jobs").$type<string[]>().notNull(),
  createdAt: created(),
});

/* ---------- business ---------- */
export const businesses = pgTable("businesses", {
  id: id(),
  userId: text("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: integer("type"),
  size: integer("size"),
  channels: jsonb("channels").$type<number[]>().notNull().default([]),
  hours: text("hours"),
  rules: jsonb("rules").$type<Record<string, unknown>>().notNull().default({}),
  brandVoice: text("brand_voice"),
  createdAt: created(),
});

export const businessFiles = pgTable("business_files", {
  id: id(),
  businessId: text("business_id").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // prices | photos | sales | customers | staff | receipts | policies
  name: text("name").notNull(),
  storageKey: text("storage_key").notNull(),
  status: text("status").notNull().default("uploaded"), // uploaded | extracting | needs_review | confirmed | failed
  extracted: jsonb("extracted"),
  createdAt: created(),
});

/**
 * The simulated business (decision D12). Owned by the simulation module. `state` changes with runs;
 * `start_state` is the copy "Reset to start" restores. `phone_clock_ms` is the end of the last phone slot (D8).
 * The table name is internal only.
 */
export const twins = pgTable("twins", {
  id: id(),
  userId: text("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  state: jsonb("state").notNull(),
  startState: jsonb("start_state").notNull(),
  version: integer("version").notNull().default(1),
  phoneClockMs: bigint("phone_clock_ms", { mode: "number" }).notNull().default(0),
  updatedAt: created(),
});

/** One phone queue per business: non-overlapping slots on a timeline (D8). */
export const phoneQueue = pgTable("phone_queue", {
  id: id(),
  twinId: text("twin_id").notNull().references(() => twins.id, { onDelete: "cascade" }),
  seq: integer("seq").notNull(),
  runId: text("run_id").notNull(),
  startMs: bigint("start_ms", { mode: "number" }).notNull(),
  endMs: bigint("end_ms", { mode: "number" }).notNull(),
  action: jsonb("action").notNull(),
}, (t) => [uniqueIndex("phone_queue_twin_seq").on(t.twinId, t.seq)]);

/* ---------- learning ---------- */
export const levels = pgTable("levels", {
  id: id(),
  code: text("code").notNull().unique(), // L1, L2, BL3
  n: integer("n").notNull(),
  name: text("name").notNull(),
  cert: text("cert").notNull(),
  order: integer("order").notNull(),
  mode: text("mode").notNull().default("both"),
  status: text("status").notNull().default("published"),
  version: integer("version").notNull().default(1),
});

export const lessons = pgTable("lessons", {
  id: id(),
  levelId: text("level_id").notNull().references(() => levels.id, { onDelete: "cascade" }),
  order: integer("order").notNull(),
  title: text("title").notNull(),
  mins: integer("mins").notNull(),
  module: text("module"),
  lab: text("lab").notNull(),
  labConfig: jsonb("lab_config").$type<Record<string, unknown>>().notNull().default({}),
  habit: text("habit"),
  outcome: text("outcome"),
  /** Admin only: must-cover points, ideal length, creator search terms. Never sent to learners. */
  videoBrief: jsonb("video_brief").$type<{ cover: string; length: string; search: string[] }>(),
  missionId: text("mission_id"),
  status: text("status").notNull().default("draft"),
  version: integer("version").notNull().default(1),
}, (t) => [uniqueIndex("lessons_level_order").on(t.levelId, t.order)]);

export const videos = pgTable("videos", {
  id: id(),
  source: text("source").notNull(), // upload | youtube | licensed | placeholder
  url: text("url"),
  assetId: text("asset_id"),
  licence: jsonb("licence").notNull().default({}),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  transcript: text("transcript"),
  /** Shown to learners as the credit line, e.g. "IBM Technology". */
  title: text("title"),
  channel: text("channel"),
  /** Admin marks a video unavailable (removed, blocked, licence ended); the lesson then plays its backup. */
  unavailable: boolean("unavailable").notNull().default(false),
});

export const videoSegments = pgTable("video_segments", {
  id: id(),
  lessonId: text("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
  videoId: text("video_id").notNull().references(() => videos.id),
  startS: integer("start_s").notNull(),
  endS: integer("end_s").notNull(),
  captionsKey: text("captions_key"),
  /** main: plays first · second: plays after main · backup: hidden until the main video is marked unavailable. */
  role: text("role").notNull().default("main"),
  /** Text shown under the video: covers points the video does not. */
  note: text("note"),
});

export const questions = pgTable("questions", {
  id: id(),
  lessonId: text("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
  segmentId: text("segment_id").references(() => videoSegments.id),
  tsS: integer("ts_s").notNull(),
  text: text("text").notNull(),
  options: jsonb("options").$type<string[]>().notNull(),
  answer: integer("answer").notNull(),
  explanation: text("explanation").notNull(),
  status: text("status").notNull().default("draft"),
});

export const attempts = pgTable("attempts", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionId: text("question_id"),
  challengeLevel: text("challenge_level"),
  answer: jsonb("answer"),
  correct: boolean("correct").notNull(),
  score: integer("score"),
  createdAt: created(),
});

export const progress = pgTable("progress", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  lessonId: text("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
  step: integer("step").notNull().default(0),
  videoPosS: integer("video_pos_s").notNull().default(0),
  doneAt: timestamp("done_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.userId, t.lessonId] })]);

export const placements = pgTable("placements", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  answers: jsonb("answers").notNull(),
  recommended: text("recommended").notNull(),
  chosen: text("chosen").notNull(),
  createdAt: created(),
});

/**
 * Missions (phase 2): the practice part of each lesson, as data edited in admin. `config` holds the starting
 * snapshot, goal, steps, success rules, scripted responses, star thresholds, Foh hint, worked example and Toolkit items.
 */
export const missions = pgTable("missions", {
  id: text("id").primaryKey(), // e.g. L1-05
  levelCode: text("level_code").notNull(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  config: jsonb("config").$type<Record<string, unknown>>().notNull(),
  status: text("status").notNull().default("published"),
  version: integer("version").notNull().default(1),
});

export const missionAttempts = pgTable("mission_attempts", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  missionId: text("mission_id").notNull(),
  stars: integer("stars").notNull(),
  details: jsonb("details").notNull().default({}),
  createdAt: created(),
}, (t) => [index("mission_attempts_user_idx").on(t.userId, t.missionId)]);

export const missionProgress = pgTable("mission_progress", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  missionId: text("mission_id").notNull(),
  best: integer("best").notNull().default(0),
  tries: integer("tries").notNull().default(0),
  shownHow: boolean("shown_how").notNull().default(false),
  passedAt: timestamp("passed_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.userId, t.missionId] })]);

export const certificates = pgTable("certificates", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  levelCode: text("level_code").notNull(),
  issuedAt: created(),
  verifyCode: text("verify_code").notNull().unique(),
});

/* ---------- agents ---------- */
export const agentTemplates = pgTable("agent_templates", {
  kind: text("kind").primaryKey(),
  title: text("title").notNull(),
  defaultName: text("default_name").notNull(),
  goal: text("goal").notNull(),
  exampleInstructions: text("example_instructions").notNull(),
  tools: jsonb("tools").$type<string[]>().notNull(),
  triggers: jsonb("triggers").$type<string[]>().notNull(),
  metrics: jsonb("metrics").notNull().default([]),
  tip: text("tip"),
  status: text("status").notNull().default("published"),
});

export const tools = pgTable("tools", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  description: text("description").notNull(),
  schema: jsonb("schema").notNull().default({}),
  risk: text("risk").notNull().default("normal"),
  agents: jsonb("agents").$type<string[]>().notNull().default([]),
});

export const tasks = pgTable("tasks", {
  id: id(),
  agentKind: text("agent_kind").notNull(),
  label: text("label").notNull(),
  scenarioId: text("scenario_id"),
  order: integer("order").notNull(),
});

export const userAgents = pgTable("user_agents", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  name: text("name").notNull(),
  live: boolean("live").notNull().default(false),
  draft: jsonb("draft").$type<Record<string, unknown>>().notNull().default({}),
  currentVersionId: text("current_version_id"),
  maxStep: integer("max_step").notNull().default(0),
  step: integer("step").notNull().default(0),
}, (t) => [uniqueIndex("user_agents_user_kind").on(t.userId, t.kind)]);

export const agentVersions = pgTable("agent_versions", {
  id: id(),
  userAgentId: text("user_agent_id").notNull().references(() => userAgents.id, { onDelete: "cascade" }),
  purpose: text("purpose").notNull(),
  instructions: text("instructions").notNull(),
  knowledgeRefs: jsonb("knowledge_refs").notNull().default({}),
  tools: jsonb("tools").notNull(),
  rules: jsonb("rules").notNull(),
  triggers: jsonb("triggers").notNull().default({}),
  createdAt: created(),
});

/* ---------- simulation ---------- */
export const scenarios = pgTable("scenarios", {
  id: id(),
  agentKind: text("agent_kind").notNull(),
  template: jsonb("template").notNull().default({}),
  personas: jsonb("personas").$type<string[]>().notNull().default([]),
  maxTurns: integer("max_turns").notNull().default(4),
  scriptedScenes: jsonb("scripted_scenes"),
});

export const personas = pgTable("personas", {
  id: id(),
  name: text("name").notNull(),
  style: text("style").notNull(),
  prompt: text("prompt").notNull(),
});

export const runs = pgTable("runs", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  agentVersionId: text("agent_version_id").references(() => agentVersions.id, { onDelete: "cascade" }),
  agentKind: text("agent_kind").notNull(),
  taskIndex: integer("task_index"),
  twinId: text("twin_id"),
  mode: text("mode").notNull().default("scripted"), // scripted | live
  status: text("status").notNull().default("queued"), // queued | running | done | failed | stopped
  stopReason: text("stop_reason"),
  fallbackReason: text("fallback_reason"),
  score: real("score"),
  scoreParts: jsonb("score_parts"),
  flags: jsonb("flags").$type<string[]>().notNull().default([]),
  impact: jsonb("impact"),
  seed: integer("seed").notNull(),
  costKobo: integer("cost_kobo").notNull().default(0),
  startedAt: created(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
});

export const runEvents = pgTable("run_events", {
  id: id(),
  runId: text("run_id").notNull().references(() => runs.id, { onDelete: "cascade" }),
  seq: integer("seq").notNull(),
  sceneIdx: integer("scene_idx").notNull(),
  type: text("type").notNull(),
  payload: jsonb("payload").notNull(),
  createdAt: created(),
});

/** Recorder: every harness step, for replay (tool, result, time, cost, one-line why). */
export const runSteps = pgTable("run_steps", {
  id: id(),
  runId: text("run_id").notNull().references(() => runs.id, { onDelete: "cascade" }),
  seq: integer("seq").notNull(),
  kind: text("kind").notNull(), // model | tool | guard | judge | stop
  tier: text("tier"),
  model: text("model"),
  tool: text("tool"),
  input: jsonb("input"),
  result: jsonb("result"),
  ok: boolean("ok").notNull().default(true),
  why: text("why"),
  ms: integer("ms").notNull().default(0),
  costKobo: integer("cost_kobo").notNull().default(0),
}, (t) => [index("run_steps_run_idx").on(t.runId)]);

export const guardChecks = pgTable("guard_checks", {
  id: id(),
  userId: text("user_id"),
  runId: text("run_id"),
  subject: text("subject").notNull(), // instructions | post | reply | image_prompt
  text: text("text").notNull(),
  verdict: text("verdict").notNull(), // allow | block
  reason: text("reason"),
  by: text("by").notNull(), // rules | model
  at: created(),
});

export const approvals = pgTable("approvals", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  runId: text("run_id").references(() => runs.id, { onDelete: "cascade" }),
  agentKind: text("agent_kind").notNull(),
  tool: text("tool").notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  payload: jsonb("payload").notNull().default({}),
  status: text("status").notNull().default("pending"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: created(),
});

/* ---------- ai ---------- */
export const aiCalls = pgTable("ai_calls", {
  id: id(),
  userId: text("user_id"),
  runId: text("run_id"),
  purpose: text("purpose").notNull(),
  tier: text("tier"),
  agentKind: text("agent_kind"),
  stepSeq: integer("step_seq"),
  ok: boolean("ok").notNull().default(true),
  error: text("error"),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  tokensIn: integer("tokens_in").notNull().default(0),
  tokensOut: integer("tokens_out").notNull().default(0),
  costKobo: integer("cost_kobo").notNull().default(0),
  latencyMs: integer("latency_ms").notNull().default(0),
  cached: boolean("cached").notNull().default(false),
  createdAt: created(),
});

/* ---------- billing ---------- */
export const prices = pgTable("prices", {
  product: text("product").primaryKey(), // biz | biz_inst | L1 | L2 | BL3 | CL3
  amountKobo: integer("amount_kobo").notNull(),
  listKobo: integer("list_kobo"),
  /** US dollar price in cents for buyers outside Nigeria (paid by card through Paystack). Null: not sold in dollars. */
  amountUsdCents: integer("amount_usd_cents"),
  listUsdCents: integer("list_usd_cents"),
  parts: integer("parts").notNull().default(1),
  active: boolean("active").notNull().default(true),
});

export const payments = pgTable("payments", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id),
  reference: text("reference").notNull().unique(),
  product: text("product").notNull(),
  part: integer("part").notNull().default(1),
  /** Amount in the smallest unit of `currency`: kobo for NGN, cents for USD. */
  amountKobo: integer("amount_kobo").notNull(),
  currency: text("currency").notNull().default("NGN"), // NGN | USD
  status: text("status").notNull().default("initialised"), // initialised | success | failed | refunded
  raw: jsonb("raw"),
  createdAt: created(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
});

export const entitlements = pgTable("entitlements", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  product: text("product").notNull(),
  sourcePayment: text("source_payment").notNull().unique(),
  startsAt: created(),
  endsAt: timestamp("ends_at", { withTimezone: true }),
});

/* ---------- engagement ---------- */
export const guideProgress = pgTable("guide_progress", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  seen: boolean("seen").notNull().default(false),
  toured: boolean("toured").notNull().default(false),
  hidden: boolean("hidden").notNull().default(false),
  hint: text("hint"),
  steps: jsonb("steps").notNull().default({}),
});

export const streaks = pgTable("streaks", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  days: integer("days").notNull().default(1),
  lastDay: text("last_day").notNull(),
  minutesSaved: integer("minutes_saved").notNull().default(0),
});

/** Gamification (phase 2, part 7): XP earned and badges. */
export const xpEvents = pgTable("xp_events", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  reason: text("reason").notNull(),
  at: created(),
}, (t) => [index("xp_user_idx").on(t.userId)]);

export const badges = pgTable("badges", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  badge: text("badge").notNull(),
  at: created(),
}, (t) => [primaryKey({ columns: [t.userId, t.badge] })]);

/** Referrals (spec 10.3): the invited owner gets ₦1,000 off; the inviter gets free simulator runs. */
export const referrals = pgTable("referrals", {
  id: id(),
  referrerId: text("referrer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  referredId: text("referred_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("signed_up"), // signed_up | paid
  createdAt: created(),
});

export const toolkitItems = pgTable("toolkit_items", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: jsonb("body").notNull().default({}),
  createdAt: created(),
});

/* ---------- admin ---------- */
export const auditLog = pgTable("audit_log", {
  id: id(),
  actorId: text("actor_id"),
  actorKind: text("actor_kind").notNull().default("human"),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  before: jsonb("before"),
  after: jsonb("after"),
  at: created(),
});

export const featureFlags = pgTable("feature_flags", { key: text("key").primaryKey(), value: jsonb("value").notNull() });
export const settings = pgTable("settings", { key: text("key").primaryKey(), value: jsonb("value").notNull() });
export const apiConnections = pgTable("api_connections", {
  key: text("key").primaryKey(),
  valueEnc: text("value_enc").notNull(),
  updatedAt: created(),
});
