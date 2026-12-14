/** Funnel module public server functions. Owns checkups, business_maps, opportunities, imagined_agents, waitlist. */
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import { QUESTION_VERSION, type CheckupAnswers, type GoalId } from "./content";
import { buildMap, opportunities } from "./map";
import type { CareerAnswers } from "@mafoh/career/content";

export async function saveCheckup(input: { anonId: string | null; userId: string | null; answers: CheckupAnswers; utm?: Record<string, string> }) {
  const db = await getDb();
  const owner = input.userId ? eq(schema.checkups.userId, input.userId) : input.anonId ? and(eq(schema.checkups.anonId, input.anonId), isNull(schema.checkups.userId)) : null;
  if (!owner) throw new Error("No owner for checkup");
  const [cur] = await db.select().from(schema.checkups).where(owner).orderBy(desc(schema.checkups.createdAt)).limit(1);
  if (cur && !cur.completedAt) {
    await db.update(schema.checkups).set({ answers: input.answers as Record<string, unknown> }).where(eq(schema.checkups.id, cur.id));
    return cur.id;
  }
  const [row] = await db.insert(schema.checkups).values({ anonId: input.anonId, userId: input.userId, answers: input.answers as Record<string, unknown>, questionVersion: QUESTION_VERSION, utm: input.utm ?? {} }).returning();
  return row.id;
}

export async function completeCheckup(checkupId: string, goal: GoalId | null) {
  const db = await getDb();
  const [c] = await db.select().from(schema.checkups).where(eq(schema.checkups.id, checkupId));
  if (!c) throw new Error("Checkup not found");
  const answers = c.answers as CheckupAnswers;
  const m = buildMap(answers, goal);
  await db.update(schema.checkups).set({ completedAt: new Date() }).where(eq(schema.checkups.id, checkupId));
  const [map] = await db.insert(schema.businessMaps).values({ checkupId, parts: m.parts, biggestPart: m.top.k, problemText: m.problem }).returning();
  const opps = opportunities(answers);
  await db.insert(schema.opportunities).values(opps.map((o, i) => ({ mapId: map.id, part: o.title, agentKind: o.id, impact: o.impact, effort: o.effort, rank: i + 1 })));
  return map.id;
}

/** Attach anonymous Check-ups to a new account (spec 4, Check-up rules). */
export async function attachCheckups(anonId: string, userId: string) {
  const db = await getDb();
  await db.update(schema.checkups).set({ userId }).where(and(eq(schema.checkups.anonId, anonId), isNull(schema.checkups.userId)));
}

export async function latestAnswers(userId: string): Promise<CheckupAnswers | null> {
  const db = await getDb();
  const rows = await db.select().from(schema.checkups).where(eq(schema.checkups.userId, userId)).orderBy(desc(schema.checkups.createdAt)).limit(10);
  const c = rows.find((r) => (r.answers as { track?: string }).track !== "career");
  return c ? (c.answers as CheckupAnswers) : null;
}

/** Career Check-up: saved as a completed checkup row marked track "career" (anonymous allowed, attached at sign-up). */
export async function saveCareer(input: { anonId: string | null; userId: string | null; answers: CareerAnswers; company?: string }) {
  const db = await getDb();
  const [row] = await db.insert(schema.checkups).values({ anonId: input.anonId, userId: input.userId, answers: { track: "career", company: input.company ?? "", ...input.answers } as Record<string, unknown>, questionVersion: QUESTION_VERSION, completedAt: new Date() }).returning();
  return row.id;
}

export async function latestCareer(userId: string): Promise<(CareerAnswers & { company?: string }) | null> {
  const db = await getDb();
  const rows = await db.select().from(schema.checkups).where(eq(schema.checkups.userId, userId)).orderBy(desc(schema.checkups.createdAt)).limit(10);
  const c = rows.find((r) => (r.answers as { track?: string }).track === "career");
  return c ? (c.answers as CareerAnswers & { company?: string }) : null;
}

export async function saveImagined(checkupId: string | null, name: string, jobs: string[]) {
  const db = await getDb();
  await db.insert(schema.imaginedAgents).values({ checkupId, name, jobs });
}

export async function joinWaitlist(contact: string, goal: string | null, note: string | null) {
  const db = await getDb();
  await db.insert(schema.waitlist).values({ contact, goal, note, consent: true });
}
