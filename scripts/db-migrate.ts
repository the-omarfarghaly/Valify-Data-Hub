/**
 * Creates or updates the sign-in tables in Postgres (Neon). Runs before every `npm run build`, so a
 * Vercel deploy keeps the schema current with no manual step. Safe to run again: it only adds what
 * is missing. Without DATABASE_URL (a local build) it does nothing.
 *
 *   npx tsx scripts/db-migrate.ts
 */
import { getMigrations } from "better-auth/db/migration";
import { Pool } from "pg";
import { buildAuthOptions } from "../lib/auth/options";
import { APP_SCHEMA_SQL } from "../lib/auth/schema";
import { databaseUrl } from "../lib/auth/rules";

async function main() {
  const url = databaseUrl();
  if (!url) {
    console.log("db-migrate: DATABASE_URL is not set, skipping (sign-in stays off until it is set).");
    return;
  }
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    // The secret is not used to build the schema; a placeholder avoids a warning when it is unset.
    const options = buildAuthOptions(pool, { ...process.env, BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || "schema-only" });
    const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(options);
    if (toBeCreated.length || toBeAdded.length) {
      console.log(`db-migrate: Better Auth tables to create: ${toBeCreated.map((t) => t.table).join(", ") || "none"}; to update: ${toBeAdded.map((t) => t.table).join(", ") || "none"}`);
      await runMigrations();
    }
    await pool.query(APP_SCHEMA_SQL);
    console.log("db-migrate: schema is up to date.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("db-migrate failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
