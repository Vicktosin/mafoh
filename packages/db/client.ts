// Server only: never import this from a client component.
import path from "node:path";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";
import { seedBase } from "./seed-data";

/**
 * Database client (decision D2). With DATABASE_URL set, uses Postgres (Neon or Supabase).
 * Without it, uses PGlite stored in .data/pglite so local development needs no install.
 * Migrations run once per process on first use.
 */
export type DB = PgliteDatabase<typeof schema>;

const g = globalThis as unknown as { __mafohDb?: Promise<DB> };
const migrationsFolder = path.join(process.cwd(), "packages/db/migrations");

async function init(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  let db: DB;
  if (url) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const postgres = (await import("postgres")).default;
    const pg = drizzle(postgres(url, { max: 5, prepare: false }), { schema });
    await migrate(pg, { migrationsFolder });
    db = pg as unknown as DB;
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data/pglite");
    if (!dir.startsWith("memory://")) (await import("node:fs")).mkdirSync(path.dirname(path.resolve(dir)), { recursive: true });
    const client = new PGlite(dir);
    db = drizzlePglite(client, { schema });
    await migratePglite(db, { migrationsFolder });
  }
  await seedBase(db);
  return db;
}

export function getDb(): Promise<DB> {
  if (!g.__mafohDb) g.__mafohDb = init().catch((e) => { g.__mafohDb = undefined; throw e; });
  return g.__mafohDb;
}

export { schema };
