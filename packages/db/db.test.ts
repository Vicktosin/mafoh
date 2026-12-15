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
    expect(lv.map((l) => l.code).sort()).toEqual(["BL3", "CL3", "L1", "L2", "L4"]);
    expect(lv.find((l) => l.code === "L4")?.status).toBe("draft");
    const ls = await db.select().from(schema.lessons);
    expect(ls).toHaveLength(50); // 12 + 12 + 9 (business Level 3) + 9 (career Level 3) + 8 (Level 4 is a draft)
    const ms = await db.select().from(schema.missions);
    expect(ms.filter((m) => m.levelCode === "L1" || m.levelCode === "L2")).toHaveLength(24);
    expect(ls.filter((l) => l.lab === "mission" && /^L[12]-/.test(l.missionId ?? "")).length).toBe(24);
    expect(ls.filter((l) => /^L[12]-/.test(l.missionId ?? "")).every((l) => ms.some((m) => m.id === l.missionId))).toBe(true);
    const qs = await db.select().from(schema.questions);
    expect(qs.every((q) => q.tsS > 0 && q.segmentId)).toBe(true);
    const at = await db.select().from(schema.agentTemplates);
    expect(at).toHaveLength(13); // 13 agents since paid ads got their own agent
    const pr = await db.select().from(schema.prices);
    expect(pr.find((p) => p.product === "biz")?.amountKobo).toBe(4_500_000);
  }, 60_000);
});
