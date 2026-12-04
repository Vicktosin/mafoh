import { describe, it, expect } from "vitest";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";
import { seedBase } from "./seed-data";

describe("database", () => {
  it("migrates and seeds idempotently", async () => {
    const db = drizzle(new PGlite(), { schema });
    await migrate(db, { migrationsFolder: path.join(__dirname, "migrations") });
    await seedBase(db);
    await seedBase(db);
    const lv = await db.select().from(schema.levels);
    expect(lv.map((l) => l.code).sort()).toEqual(["BL3", "L1", "L2"]);
    const ls = await db.select().from(schema.lessons);
    expect(ls).toHaveLength(33);
    const qs = await db.select().from(schema.questions);
    expect(qs.every((q) => q.tsS > 0 && q.segmentId)).toBe(true);
    const at = await db.select().from(schema.agentTemplates);
    expect(at).toHaveLength(12);
    const pr = await db.select().from(schema.prices);
    expect(pr.find((p) => p.product === "biz")?.amountKobo).toBe(4_500_000);
  }, 60_000);
});
