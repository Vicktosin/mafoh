/**
 * Gamification (phase 2, part 7): XP, ranks and badges. Owned by the engagement module.
 * XP is earned for lessons, missions (more for more stars), first agent runs and level certificates.
 */
import { and, eq, sum } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";

export const BADGES: Record<string, { title: string; text: string }> = {
  first_lesson: { title: "First step", text: "You finished your first lesson" },
  first_mission: { title: "Mission done", text: "You passed your first mission" },
  three_stars: { title: "Star player", text: "You earned 3 stars on a mission" },
  five_three_stars: { title: "Shining", text: "3 stars on 5 missions" },
  first_agent: { title: "Agent builder", text: "Your first agent went to work" },
  streak_3: { title: "On a roll", text: "3 days in a row" },
  streak_7: { title: "Week strong", text: "7 days in a row" },
  level_L1: { title: "AI basics", text: "Level 1 complete" },
  level_L2: { title: "Agent maker", text: "Level 2 complete" },
  level_BL3: { title: "AI for business", text: "Level 3 complete" },
  level_L4: { title: "Business leader", text: "Level 4 complete" },
};

/** Ranks every 150 XP, in plain words. */
export const RANKS = ["Getting started", "Learner", "Explorer", "Builder", "Pro", "Expert", "Leader"];
export const rankOf = (xp: number) => {
  const i = Math.min(RANKS.length - 1, Math.floor(xp / 150));
  return { n: i + 1, name: RANKS[i], next: (i + 1) * 150, into: xp - i * 150 };
};

export interface XpResult { gained: number; total: number; rank: ReturnType<typeof rankOf>; rankUp: boolean; badges: { id: string; title: string; text: string }[] }

export async function xpTotal(userId: string) {
  const db = await getDb();
  const [r] = await db.select({ s: sum(schema.xpEvents.amount) }).from(schema.xpEvents).where(eq(schema.xpEvents.userId, userId));
  return Number(r?.s ?? 0);
}

export async function myBadges(userId: string) {
  const db = await getDb();
  return db.select().from(schema.badges).where(eq(schema.badges.userId, userId));
}

/** Gives a badge once. Returns it if it is new. */
export async function giveBadge(userId: string, badge: keyof typeof BADGES | string) {
  if (!BADGES[badge]) return null;
  const db = await getDb();
  const r = await db.insert(schema.badges).values({ userId, badge }).onConflictDoNothing().returning();
  return r.length ? { id: badge, ...BADGES[badge] } : null;
}

/** Adds XP (a reason that ends with ":once" is only ever counted once) and checks the badges it may unlock. */
export async function awardXp(userId: string, amount: number, reason: string, extraBadges: string[] = [], missionBests: number[] = []): Promise<XpResult> {
  const db = await getDb();
  const before = await xpTotal(userId);
  let gained = amount;
  if (reason.endsWith(":once")) {
    const [dup] = await db.select({ id: schema.xpEvents.id }).from(schema.xpEvents).where(and(eq(schema.xpEvents.userId, userId), eq(schema.xpEvents.reason, reason)));
    if (dup) gained = 0;
  }
  if (gained) await db.insert(schema.xpEvents).values({ userId, amount: gained, reason });
  const total = before + gained;
  const newBadges = [];
  for (const b of extraBadges) { const x = await giveBadge(userId, b); if (x) newBadges.push(x); }
  // Mission badges: the missions module passes the learner's best stars (module boundary: no cross-table reads).
  if (missionBests.some((b) => b >= 1)) { const x = await giveBadge(userId, "first_mission"); if (x) newBadges.push(x); }
  if (missionBests.some((b) => b >= 3)) { const x = await giveBadge(userId, "three_stars"); if (x) newBadges.push(x); }
  if (missionBests.filter((b) => b >= 3).length >= 5) { const x = await giveBadge(userId, "five_three_stars"); if (x) newBadges.push(x); }
  const [st] = await db.select().from(schema.streaks).where(eq(schema.streaks.userId, userId));
  if (st && st.days >= 3) { const x = await giveBadge(userId, "streak_3"); if (x) newBadges.push(x); }
  if (st && st.days >= 7) { const x = await giveBadge(userId, "streak_7"); if (x) newBadges.push(x); }
  return { gained, total, rank: rankOf(total), rankUp: rankOf(total).n > rankOf(before).n, badges: newBadges };
}
