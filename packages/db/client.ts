// Server only: never import this from a client component.
import path from "node:path";
import { sql } from "drizzle-orm";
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
    const debug = process.env.MAFOH_DB_DEBUG === "1"
      ? (conn: number, q: string) => console.log(`[db ${new Date().toISOString().slice(11, 23)} c${conn}] ${q.replace(/\s+/g, " ").slice(0, 110)}`)
      : undefined;
    const pg = drizzle(postgres(url, { max: 5, prepare: false, debug }), { schema });
    await migrate(pg, { migrationsFolder });
    // Supabase also serves the public schema to browsers through its Data API (with the publishable key).
    // Row level security with no policies shuts that door; this server connects as the table owner, which RLS
    // does not restrict. Runs every start, so new tables are covered too.
    await pg.execute(sql.raw(`DO $$ DECLARE t record; BEGIN FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity LOOP EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename); END LOOP; END $$;`));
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
