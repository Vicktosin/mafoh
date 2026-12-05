/**
 * Saved business state (scope correction item 4, decision D12). Owned by the simulation module.
 * Created from the owner's business profile and Check-up; changed by runs; "Reset to start" restores the starting
 * copy and never touches learner progress (which lives in the learning module's tables).
 */
import { desc, eq, max } from "drizzle-orm";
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

/**
 * The owner confirmed real business data (prices, hours, delivery...). It becomes both the current state and the
 * starting copy, so "Reset to start" keeps it. Creates the business state first if needed.
 */
export async function updateTwinBusiness(userId: string, seed: () => Promise<{ bizName: string; answers: CheckupAnswers }>, p: { items?: { n: string; p: number; stock?: number }[]; hours?: string; delivery?: string; fee?: number; returns?: string; bizName?: string }) {
  const db = await getDb();
  const t = await getOrCreateTwin(userId, seed);
  const apply = (w: World): World => ({
    ...w,
    ...(p.bizName ? { bizName: p.bizName } : {}),
    ...(p.hours ? { hours: p.hours } : {}),
    ...(p.delivery ? { delivery: p.delivery } : {}),
    ...(p.fee != null ? { fee: p.fee } : {}),
    ...(p.returns ? { returns: p.returns } : {}),
    ...(p.items?.length ? { items: p.items.map((x, i) => ({ n: x.n, p: x.p, stock: x.stock ?? [14, 6, 9, 20, 12][i % 5], reorder: 5 })) } : {}),
  });
  const [cur] = await db.select().from(schema.twins).where(eq(schema.twins.id, t.id));
  await db.update(schema.twins).set({ state: apply(cur.state as World), startState: apply(cur.startState as World), version: cur.version + 1, updatedAt: new Date() }).where(eq(schema.twins.id, t.id));
  return apply(cur.state as World);
}

export async function getTwinState(userId: string): Promise<World | null> {
  const db = await getDb();
  const [cur] = await db.select().from(schema.twins).where(eq(schema.twins.userId, userId));
  return cur ? (cur.state as World) : null;
}

/** Removes the saved business and its phone queue (cascade). It is rebuilt from samples on the next run. */
export async function deleteTwin(userId: string) {
  const db = await getDb();
  await db.delete(schema.twins).where(eq(schema.twins.userId, userId));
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
/**
 * `manual`: the learner started this run by hand. For the best experience (founder, 5 December 2026), a hand-started
 * run cuts short the unwatched rest of the learner's previous hand-started run, so they never wait for a run they
 * skipped. Runs started within 3 seconds of each other (two agents at once) and triggered runs still queue.
 */
export async function commitRunToTwin(tx: DB, o: { twinId: string; version: number; state: World; runId: string; durationMs: number; now: number; action: unknown; manual?: boolean }) {
  const [cur] = await tx.select().from(schema.twins).where(eq(schema.twins.id, o.twinId)).for("update");
  if (!cur || cur.version !== o.version) return null;
  let clock = cur.phoneClockMs;
  if (o.manual && clock > o.now) {
    const [prev] = await tx.select().from(schema.phoneQueue).where(eq(schema.phoneQueue.twinId, o.twinId)).orderBy(desc(schema.phoneQueue.seq)).limit(1);
    const prevManual = (prev?.action as { manual?: boolean } | null)?.manual;
    if (prev && prevManual && prev.startMs <= o.now - 3000) {
      await tx.update(schema.phoneQueue).set({ endMs: o.now }).where(eq(schema.phoneQueue.id, prev.id));
      clock = o.now;
    }
  }
  const startMs = Math.max(clock, o.now);
  const endMs = startMs + o.durationMs;
  const [last] = await tx.select({ n: max(schema.phoneQueue.seq) }).from(schema.phoneQueue).where(eq(schema.phoneQueue.twinId, o.twinId));
  await tx.insert(schema.phoneQueue).values({ twinId: o.twinId, seq: (last?.n ?? -1) + 1, runId: o.runId, startMs, endMs, action: o.action as object });
  await tx.update(schema.twins).set({ state: o.state, version: cur.version + 1, phoneClockMs: endMs, updatedAt: new Date() }).where(eq(schema.twins.id, o.twinId));
  return { startMs, endMs };
}
