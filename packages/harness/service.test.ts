import { describe, it, expect, beforeAll } from "vitest";
import { eq } from "drizzle-orm";

process.env.PGLITE_DIR = "memory://";

describe("run service with the database (no AI key)", () => {
  let db: Awaited<ReturnType<typeof import("@mafoh/db/client").getDb>>;
  let schema: typeof import("@mafoh/db/schema");
  let startRun: typeof import("./service").startRun;
  let resetTwin: typeof import("@mafoh/simulation/store").resetTwin;
  let userId = "";
  const business = async () => ({ bizName: "Grace Pharmacy", answers: { type: 0, volume: 1 } });

  beforeAll(async () => {
    const c = await import("@mafoh/db/client");
    db = await c.getDb();
    schema = c.schema;
    ({ startRun } = await import("./service"));
    ({ resetTwin } = await import("@mafoh/simulation/store"));
    const [u] = await db.insert(schema.users).values({ phone: "+2348030000001", name: "Grace" }).returning();
    userId = u.id;
    const [lesson] = await db.select().from(schema.lessons).limit(1);
    await db.insert(schema.progress).values({ userId, lessonId: lesson.id, step: 3, doneAt: new Date() });
  }, 120_000);

  const agent = (name: string) => ({ name, goal: "Answer customers and take orders", instr: "Be warm. Check the price list.", tools: { get_price_list: true, check_stock: true, create_order: true, give_discount: true, hand_to_owner: true, get_business_info: true }, maxDisc: 5, refundApproval: true });

  it("two agents started at the same moment never share the phone, and both finish", async () => {
    const [a, b] = await Promise.all([
      startRun({ userId, kind: "wa", agentVersionId: null as unknown as string, agent: agent("Dash"), task: 0, business }),
      startRun({ userId, kind: "sb", agentVersionId: null as unknown as string, agent: agent("Tunde"), task: 1, business }),
    ]);
    const slots = [a.slot, b.slot].sort((x, y) => x.startMs - y.startMs);
    expect(slots[1].startMs).toBeGreaterThanOrEqual(slots[0].endMs);
    const runs = await db.select().from(schema.runs).where(eq(schema.runs.userId, userId));
    expect(runs).toHaveLength(2);
    expect(runs.every((r) => r.mode === "scripted" && r.status === "done")).toBe(true);
    const steps = await db.select().from(schema.runSteps).where(eq(schema.runSteps.runId, a.runId));
    expect(steps.length).toBeGreaterThan(3);
    const [twin] = await db.select().from(schema.twins).where(eq(schema.twins.userId, userId));
    expect(twin.version).toBe(3);
    // both orders were saved: 2 + 2 of the first item
    const state = twin.state as { items: { stock: number }[]; orders: unknown[] };
    expect(state.orders).toHaveLength(2);
    expect(state.items[0].stock).toBe(14 - 4);
  }, 120_000);

  it("reset to start restores stock and leaves learner progress unchanged", async () => {
    await resetTwin(userId);
    const [twin] = await db.select().from(schema.twins).where(eq(schema.twins.userId, userId));
    const state = twin.state as { items: { stock: number }[]; orders: unknown[] };
    expect(state.items[0].stock).toBe(14);
    expect(state.orders).toHaveLength(0);
    const prog = await db.select().from(schema.progress).where(eq(schema.progress.userId, userId));
    expect(prog).toHaveLength(1);
    expect(prog[0].step).toBe(3);
  }, 60_000);
});
