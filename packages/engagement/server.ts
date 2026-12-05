/** Engagement module: app guide state, streaks and hours saved, toolkit items (spec 10). */
import { eq } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";

export interface GuideState { seen: boolean; toured: boolean; hidden: boolean; hint: string | null; steps: Record<string, boolean> }

export async function getGuide(userId: string): Promise<GuideState> {
  const db = await getDb();
  const [g] = await db.select().from(schema.guideProgress).where(eq(schema.guideProgress.userId, userId));
  return g ? { seen: g.seen, toured: g.toured, hidden: g.hidden, hint: g.hint, steps: (g.steps ?? {}) as Record<string, boolean> } : { seen: false, toured: false, hidden: false, hint: null, steps: {} };
}

export async function setGuide(userId: string, p: Partial<GuideState>) {
  const db = await getDb();
  const cur = await getGuide(userId);
  const next = { ...cur, ...p, steps: { ...cur.steps, ...(p.steps ?? {}) } };
  await db.insert(schema.guideProgress).values({ userId, ...next })
    .onConflictDoUpdate({ target: schema.guideProgress.userId, set: next });
  return next;
}

const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

export async function getStreak(userId: string) {
  const db = await getDb();
  const [s] = await db.select().from(schema.streaks).where(eq(schema.streaks.userId, userId));
  if (!s) return { days: 1, minutesSaved: 0 };
  const alive = s.lastDay === today() || s.lastDay === yesterday();
  return { days: alive ? s.days : 1, minutesSaved: s.minutesSaved };
}

/** Called when the learner completes something today. Adds minutes saved (from the Simulate step). */
export async function touchStreak(userId: string, minutesSaved = 0) {
  const db = await getDb();
  const [s] = await db.select().from(schema.streaks).where(eq(schema.streaks.userId, userId));
  if (!s) { await db.insert(schema.streaks).values({ userId, days: 1, lastDay: today(), minutesSaved }); return; }
  const days = s.lastDay === today() ? s.days : s.lastDay === yesterday() ? s.days + 1 : 1;
  await db.update(schema.streaks).set({ days, lastDay: today(), minutesSaved: s.minutesSaved + minutesSaved }).where(eq(schema.streaks.userId, userId));
}

export async function recordReferral(referrerId: string, referredId: string) {
  if (referrerId === referredId) return;
  const db = await getDb();
  await db.insert(schema.referrals).values({ referrerId, referredId }).onConflictDoNothing();
}

/** The referral this user signed up with, if its discount is still unused. */
export async function unusedReferral(userId: string) {
  const db = await getDb();
  const [r] = await db.select().from(schema.referrals).where(eq(schema.referrals.referredId, userId));
  return r && r.status === "signed_up" ? r : null;
}

export async function markReferralPaid(userId: string) {
  const db = await getDb();
  await db.update(schema.referrals).set({ status: "paid" }).where(eq(schema.referrals.referredId, userId));
}

export async function referralStats(userId: string) {
  const db = await getDb();
  const rows = await db.select().from(schema.referrals).where(eq(schema.referrals.referrerId, userId));
  return { invited: rows.length, paid: rows.filter((r) => r.status === "paid").length };
}

/** Saves (or refreshes) a Toolkit item: one per title, keeping the learner's latest best version. */
export async function addToolkit(userId: string, kind: string, title: string, body: object = {}) {
  const db = await getDb();
  const cur = await db.select().from(schema.toolkitItems).where(eq(schema.toolkitItems.userId, userId));
  const same = cur.find((c) => c.title === title);
  if (same) { await db.update(schema.toolkitItems).set({ body, kind }).where(eq(schema.toolkitItems.id, same.id)); return; }
  await db.insert(schema.toolkitItems).values({ userId, kind, title, body });
}

export async function toolkit(userId: string) {
  const db = await getDb();
  return db.select().from(schema.toolkitItems).where(eq(schema.toolkitItems.userId, userId));
}
