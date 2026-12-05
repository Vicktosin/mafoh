/**
 * Saved business state (scope correction item 4, decision D12). Owned by the simulation module.
 * Created from the owner's business profile and Check-up; changed by runs; "Reset to start" restores the starting
 * copy and never touches learner progress (which lives in the learning module's tables).
 */
import { eq, max } from "drizzle-orm";
import { getDb, schema, type DB } from "@mafoh/db/client";
import type { CheckupAnswers } from "@mafoh/funnel/content";
import { makeWorld, type World } from "./world";

export interface TwinRow { id: string; state: World; version: number; phoneClockMs: number }

export async function getOrCreateTwin(userId: string, seed: () => Promise<{ bizName: string; answers: CheckupAnswers }>): Promise<TwinRow> {
  const db = await getDb();
  const [cur] = await db.select().from(schema.twins).where(eq(schema.twins.userId, userId));
  if (cur) return { id: cur.id, state: cur.state as World, version: cur.version, phoneClockMs: cur.phoneClockMs };
  const s = await seed();
  const world = makeWorld({ bizName: s.bizName, answers: s.answers });
  const [row] = await db.insert(schema.twins).values({ userId, state: world, startState: world }).onConflictDoNothing().returning();
  if (!row) return getOrCreateTwin(userId, seed);
  return { id: row.id, state: world, version: row.version, phoneClockMs: row.phoneClockMs };
}

/** Restore the starting copy. Learner progress is untouched (different module, different tables). */
export async function resetTwin(userId: string) {
  const db = await getDb();
  const [cur] = await db.select().from(schema.twins).where(eq(schema.twins.userId, userId));
  if (!cur) return false;
  await db.update(schema.twins).set({ state: cur.startState, version: cur.version + 1, updatedAt: new Date() }).where(eq(schema.twins.id, cur.id));
  return true;
}

/**
 * Inside a transaction: lock the business row, check nobody changed it since `version`, save the new state and
 * take the next phone slot (D8: one phone queue per business, non-overlapping slots).
 * Returns null when the state changed meanwhile (the caller recomputes the run).
 */
export async function commitRunToTwin(tx: DB, o: { twinId: string; version: number; state: World; runId: string; durationMs: number; now: number; action: unknown }) {
  const [cur] = await tx.select().from(schema.twins).where(eq(schema.twins.id, o.twinId)).for("update");
  if (!cur || cur.version !== o.version) return null;
  const startMs = Math.max(cur.phoneClockMs, o.now);
  const endMs = startMs + o.durationMs;
  const [last] = await tx.select({ n: max(schema.phoneQueue.seq) }).from(schema.phoneQueue).where(eq(schema.phoneQueue.twinId, o.twinId));
  await tx.insert(schema.phoneQueue).values({ twinId: o.twinId, seq: (last?.n ?? -1) + 1, runId: o.runId, startMs, endMs, action: o.action as object });
  await tx.update(schema.twins).set({ state: o.state, version: cur.version + 1, phoneClockMs: endMs, updatedAt: new Date() }).where(eq(schema.twins.id, o.twinId));
  return { startMs, endMs };
}
