/**
 * Local fixture source for checking pages without a BigQuery credential (verify skill).
 *
 * When `PP_FIXTURE_DIR` is set and the app is NOT a production build, `runQuery` reads
 * `<PP_FIXTURE_DIR>/<fixtureKey(sql, params)>.json` (an array of rows) instead of calling BigQuery.
 * A missing file throws, so the page shows its error state. Fixture files hold real client names:
 * keep them out of git (`fixtures/` is ignored). `scripts/fixture-sql.ts` prints a query with its
 * key, ready to run read-only in BigQuery.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

type Params = Record<string, unknown>;

export function fixtureDir(env: Record<string, string | undefined> = process.env): string | null {
  if (env.NODE_ENV === "production") return null;
  return env.PP_FIXTURE_DIR || null;
}

export function fixtureKey(sql: string, params: Params): string {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => [k, params[k]]);
  return createHash("sha256").update(sql.trim()).update(JSON.stringify(sorted)).digest("hex").slice(0, 16);
}

export function readFixture<T>(dir: string, sql: string, params: Params): T[] {
  const file = path.join(dir, `${fixtureKey(sql, params)}.json`);
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T[];
  } catch {
    throw new Error(`No local fixture for this query: ${file}`);
  }
}

/** The query with each @param replaced by a quoted literal (string parameters only). */
export function inlineParams(sql: string, params: Params): string {
  return sql.replace(/@([a-z_]+)\b/gi, (m, name: string) =>
    name in params ? `'${String(params[name]).replace(/'/g, "\\'")}'` : m,
  );
}
