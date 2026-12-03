/**
 * Helpers for the Journey SQL files in sql/journey/.
 * The files use BigQuery named parameters (@start_day ...). `renderSql` replaces them with quoted
 * literals so the same text can be run by hand (BigQuery console or the MCP connector).
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export type SqlParams = Record<string, string>;

export const SNAPSHOT_SQL_FILES = {
  server: "snapshot_server.sql",
  timing: "snapshot_timing.sql",
  app: "snapshot_app.sql",
  ocrstop: "snapshot_ocrstop.sql",
} as const;

export function readSql(file: string, root = process.cwd()): string {
  return readFileSync(path.join(root, "sql", "journey", file), "utf8");
}

/** Replace every @name with a quoted literal. Throws if a parameter is missing or not a plain date. */
export function renderSql(sql: string, params: SqlParams): string {
  return sql.replace(/@([a-z_]+)/g, (m, name: string) => {
    const v = params[name];
    if (v === undefined) throw new Error(`Missing SQL parameter @${name}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error(`Parameter @${name} must be YYYY-MM-DD`);
    return `'${v}'`;
  });
}
