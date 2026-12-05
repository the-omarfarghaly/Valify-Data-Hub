/**
 * Snapshot query results to builder input. Shared by scripts/journey-snapshot.ts and the live
 * provider in lib/data/journey.ts, so both build the page from exactly the same rows.
 */
import { parseClient, parseDur, parseSig, parseTsv, type RawData } from "./build";
import { SNAPSHOT_SQL_FILES } from "./sql";
import type { Env } from "./types";

export type Cells = (string | null)[][];

/** Query results as cell arrays, in the column order of each SQL file's final SELECT. */
export type QueryCells = Record<keyof typeof SNAPSHOT_SQL_FILES, Cells>;

export const SNAPSHOT_COLUMNS: Record<keyof QueryCells, string[]> = {
  server: ["part", "sig"],
  timing: ["part", "dur", "clients", "still_open"],
  app: ["section", "part", "body"],
  ocrstop: ["part", "body"],
};

/** Named-object rows (BigQuery client) to cell arrays. */
export function rowsToCells(key: keyof QueryCells, rows: readonly Record<string, unknown>[]): Cells {
  return rows.map((r) => SNAPSHOT_COLUMNS[key].map((c) => (r[c] == null ? null : String(r[c]))));
}

const DAY = 86_400_000;
export const addDays = (iso: string, d: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + d * DAY).toISOString().slice(0, 10);

/** Weeks in a snapshot (decision D-12). */
export const SNAPSHOT_WEEKS = 12;

/** Spec window used for the reconciliation rows (docs/journey/RECONCILIATION.md). */
export const SPEC_WINDOW = { from: "2026-11-02", to: "2026-12-01" } as const;

/** SQL parameters for a snapshot that ends on the Sunday `through`. */
export function snapshotParams(through: string, today: string, firstMonday = addDays(through, -(SNAPSHOT_WEEKS * 7 - 1))) {
  return {
    start_day: firstMonday,
    end_day: addDays(through, 2),
    data_end: today,
    spec_from: SPEC_WINDOW.from,
    spec_to: SPEC_WINDOW.to,
  };
}

export function toRawData(c: QueryCells): RawData {
  const lines = (v: string | null) => (v ? parseTsv(v) : []);
  const sig = c.server.flatMap((r) => lines(r[1]).map(parseSig));
  const dur = c.timing.flatMap((r) => lines(r[1]).map(parseDur));
  // The clients and still-open lists repeat on every timing row: read them once.
  const first = c.timing[0] ?? [];
  const clients = lines(first[2] ?? null).map(parseClient);
  const stillOpen: Partial<Record<Env, number>> = {};
  for (const [e, n] of lines(first[3] ?? null)) stillOpen[e as Env] = Number(n);
  const app: RawData["app"] = { logs: [], screens: [], nocall: [], back: [], lexit: [], ocrstop: [] };
  for (const [section, , body] of c.app) {
    // "ocrstop" comes from its own query (an earlier version of the app query also returned it).
    if (section && section !== "ocrstop" && section in app) app[section as keyof RawData["app"]].push(...lines(body));
  }
  app.ocrstop = c.ocrstop.flatMap((r) => lines(r[1]));
  return { sig, dur, clients, stillOpen, app };
}
