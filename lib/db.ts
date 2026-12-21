import "server-only";
import { Pool } from "pg";
import { databaseUrl } from "@/lib/auth/rules";

/**
 * One small Postgres pool per server instance (Neon, from the Vercel integration). It holds the
 * access list, sessions and the activity log only. BigQuery data never goes here.
 */
let pool: Pool | null = null;

export function getPool(): Pool {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set");
  if (!pool) pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
  return pool;
}
