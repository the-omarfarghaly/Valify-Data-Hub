import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { cached, runQuery } from "@/lib/bigquery";
import { dryRunBytes, runCappedQuery } from "@/lib/bigquery/client";
import { todayCairo } from "@/lib/dates";
import { buildSnapshot, parseClient, parseDur, parseSig, type RawData } from "@/lib/journey/build";
import { rowsToCells, snapshotParams, toRawData, type QueryCells } from "@/lib/journey/cells";
import { readSql, SNAPSHOT_SQL_FILES } from "@/lib/journey/sql";
import type { Env, EnvSnapshot, JourneyNames, JourneySnapshot } from "@/lib/journey/types";

/**
 * Journey data. One interface, two providers (decision D-07):
 *
 *   JOURNEY_SOURCE=snapshot (default)  reads data/journey/snapshot-<date>.json, made by
 *                                      scripts/journey-snapshot.ts. No BigQuery at runtime.
 *   JOURNEY_SOURCE=live                runs the four snapshot queries itself (about 44.8 GB), on the
 *                                      app's BigQuery login. Cached for 7 days under its own tag; the
 *                                      Refresh button and a new week run them again (decision D-21).
 *   JOURNEY_SOURCE=summary             reads the weekly summary tables (sql/journey/summary_*.sql)
 *                                      once they exist. A few MB per read, cached for 12 hours.
 *
 * Both return the same JourneySnapshot shape, built by the same code (lib/journey/build.ts), so the
 * page does not change when the source changes. The snapshot and summary sources never read
 * meta_data or ml_errors; the live source does, through the snapshot queries (D-21).
 */
export type JourneySourceId = "snapshot" | "summary" | "live";

export interface JourneyProvider {
  readonly id: JourneySourceId;
  load(): Promise<JourneySnapshot>;
}

/** Where snapshots live. JOURNEY_DATA_DIR overrides it (used by the end-to-end checks). */
const DATA_DIR = process.env.JOURNEY_DATA_DIR ? path.resolve(process.env.JOURNEY_DATA_DIR) : path.join(process.cwd(), "data", "journey");

/** Today in Cairo. JOURNEY_TODAY (YYYY-MM-DD) overrides it, so the end-to-end checks can show the old-snapshot state. */
export function journeyToday(real: string): string {
  const t = process.env.JOURNEY_TODAY;
  return t && /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : real;
}

/** Newest committed snapshot file name, or null if there is none. */
export function latestSnapshotFile(dir = DATA_DIR): string | null {
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir).filter((f) => /^snapshot-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  return files.length ? files[files.length - 1] : null;
}

export const snapshotProvider: JourneyProvider = {
  id: "snapshot",
  async load() {
    const file = latestSnapshotFile();
    if (!file) throw new Error("No Journey snapshot found in data/journey. Run scripts/journey-snapshot.ts.");
    const snap = JSON.parse(readFileSync(path.join(DATA_DIR, file), "utf8")) as JourneySnapshot;
    if (snap.version !== 1) throw new Error(`Unsupported Journey snapshot version ${String(snap.version)}.`);
    return snap;
  },
};

// ---------------------------------------------------------------------------------------------
// Summary tables provider
// ---------------------------------------------------------------------------------------------

interface SummaryRow {
  section: string;
  fields: string[];
  n: number;
}

/** Turn summary table rows into the raw rows the builder takes (same shape as the snapshot queries). */
export function summaryRowsToRaw(rows: readonly SummaryRow[]): RawData {
  const raw: RawData = {
    sig: [],
    dur: [],
    clients: [],
    stillOpen: {},
    app: { logs: [], screens: [], nocall: [], back: [], lexit: [], ocrstop: [] },
  };
  for (const r of rows) {
    const line = [...r.fields, String(r.n)];
    if (r.section === "sig") raw.sig.push(parseSig(line));
    else if (r.section === "dur") raw.dur.push(parseDur(line));
    else if (r.section === "client") raw.clients.push(parseClient(line));
    else if (r.section.startsWith("app:")) {
      const s = r.section.slice(4) as keyof RawData["app"];
      if (s in raw.app) raw.app[s].push(line);
    }
  }
  return raw;
}

const SNAPSHOT_WEEKS = 12;
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The last full Monday-to-Sunday week (Cairo) before `today`: its Sunday. */
export function lastFullWeekEnd(today: string): string {
  const t = Date.parse(`${today}T00:00:00Z`);
  const dow = new Date(t).getUTCDay(); // 0 = Sunday
  return iso(t - (dow === 0 ? 7 : dow) * DAY);
}

/** Bundles split into products (D-11): JOURNEY_PRODUCT_BUNDLES, else data/journey/product-bundles.json. */
function productBundlesFromEnv(): Set<string> {
  const raw = process.env.JOURNEY_PRODUCT_BUNDLES;
  if (raw) {
    try {
      return new Set(JSON.parse(raw) as string[]);
    } catch {
      throw new Error("JOURNEY_PRODUCT_BUNDLES must be a JSON array of bundle names.");
    }
  }
  const file = path.join(DATA_DIR, "product-bundles.json");
  return existsSync(file) ? new Set(JSON.parse(readFileSync(file, "utf8")) as string[]) : new Set();
}

const loadSummary = cached("journey:summary", async (through: string): Promise<JourneySnapshot> => {
  const firstMonday = iso(Date.parse(`${through}T00:00:00Z`) - (SNAPSHOT_WEEKS * 7 - 1) * DAY);
  const lastMonday = iso(Date.parse(`${through}T00:00:00Z`) - 6 * DAY);
  const sql = readSql("summary_read.sql");
  const env: Partial<Record<Env, EnvSnapshot>> = {};
  let built: JourneySnapshot | null = null;
  for (const e of ["production", "stage"] as const) {
    const rows = await runQuery<SummaryRow>(sql, { env: e, first_week: firstMonday, last_week: lastMonday });
    const raw = summaryRowsToRaw(rows.map((r) => ({ ...r, n: Number(r.n) })));
    const res = buildSnapshot(raw, { firstMonday, dataThrough: through, queriedAt: new Date().toISOString(), productBundles: productBundlesFromEnv() });
    env[e] = res.snapshot.env[e];
    built = res.snapshot;
  }
  return { ...built!, env: env as Record<Env, EnvSnapshot> };
});

export const summaryProvider: JourneyProvider = {
  id: "summary",
  load: () => loadSummary(lastFullWeekEnd(new Date().toISOString().slice(0, 10))),
};

// ---------------------------------------------------------------------------------------------
// Live source (decision D-21): the app runs the snapshot queries itself.
// ---------------------------------------------------------------------------------------------

const GB = 1e9;
/** Same limits as the snapshot script: refuse before spending anything if a query would pass them. */
export const LIVE_LIMITS = { perQuery: 20 * GB, total: 80 * GB } as const;
/** Cache tag of the live result. Only the Journey Refresh button clears it (not Service Performance). */
export const JOURNEY_LIVE_TAG = "journey-live";
const WEEK_SECONDS = 7 * 24 * 60 * 60;

export interface LiveRunner {
  dryRun(sql: string, params: Record<string, string>): Promise<number>;
  run(key: keyof QueryCells, sql: string, params: Record<string, string>): Promise<{ rows: Record<string, unknown>[]; billed: number }>;
}

export interface LiveResult {
  snapshot: JourneySnapshot;
  names: JourneyNames;
  billedBytes: number;
}

/**
 * Run the four snapshot queries for the weeks ending on `through` and build the snapshot.
 * Dry runs first: nothing is billed if a query would pass 20 GB or the run 80 GB.
 */
export async function loadLive(
  through: string,
  today: string,
  productBundles: ReadonlySet<string>,
  runner: LiveRunner,
  limits: { perQuery: number; total: number } = LIVE_LIMITS,
): Promise<LiveResult> {
  if (!productBundles.size) throw new Error("JOURNEY_PRODUCT_BUNDLES is not set: the live source needs the list of bundles split into products (D-11).");
  const params = snapshotParams(through, today);
  const keys = Object.keys(SNAPSHOT_SQL_FILES) as (keyof QueryCells)[];
  const sqls = Object.fromEntries(keys.map((k) => [k, readSql(SNAPSHOT_SQL_FILES[k])])) as Record<keyof QueryCells, string>;

  const bytes = await Promise.all(keys.map((k) => runner.dryRun(sqls[k], params)));
  keys.forEach((k, i) => {
    if (bytes[i] > limits.perQuery) throw new Error(`Journey ${k} query would scan ${(bytes[i] / GB).toFixed(1)} GB, over the ${limits.perQuery / GB} GB limit.`);
  });
  const total = bytes.reduce((a, b) => a + b, 0);
  if (total > limits.total) throw new Error(`Journey refresh would scan ${(total / GB).toFixed(1)} GB, over the ${limits.total / GB} GB limit.`);

  const results = await Promise.all(keys.map((k) => runner.run(k, sqls[k], params)));
  const cells = Object.fromEntries(keys.map((k, i) => [k, rowsToCells(k, results[i].rows)])) as QueryCells;
  const firstMonday = params.start_day;
  const { snapshot, names } = buildSnapshot(toRawData(cells), { firstMonday, dataThrough: through, queriedAt: new Date().toISOString(), productBundles });
  return { snapshot, names, billedBytes: results.reduce((a, r) => a + r.billed, 0) };
}

const bigQueryRunner: LiveRunner = {
  dryRun: (sql, params) => dryRunBytes(sql, params),
  run: (key, sql, params) => runCappedQuery<Record<string, unknown>>(sql, params, LIVE_LIMITS.perQuery, `journey-${key}`),
};

/** Cached per week ending (`through`): a new week is a new key, so it runs once that week. */
const loadLiveCached = unstable_cache(
  async (through: string): Promise<LiveResult> => {
    const r = await loadLive(through, todayCairo(), productBundlesFromEnv(), bigQueryRunner);
    console.info(`Journey live refresh through ${through}: ${(r.billedBytes / GB).toFixed(2)} GB billed.`);
    return r;
  },
  ["journey:live"],
  { revalidate: WEEK_SECONDS, tags: [JOURNEY_LIVE_TAG] },
);

/**
 * JOURNEY_SOURCE when set. Otherwise live on the Vercel production deployment (owner decision,
 * D-21), and the committed snapshot everywhere else (previews, local, tests), so previews do not
 * run 44.8 GB queries.
 */
export function journeySourceId(): JourneySourceId {
  const v = process.env.JOURNEY_SOURCE;
  if (v === "summary" || v === "live" || v === "snapshot") return v;
  return process.env.VERCEL_ENV === "production" ? "live" : "snapshot";
}

export function journeyProvider(): JourneyProvider {
  return journeySourceId() === "summary" ? summaryProvider : snapshotProvider;
}

export interface JourneyData {
  snapshot: JourneySnapshot;
  source: JourneySourceId;
  /** Real names when known: from the live query, else JOURNEY_NAMES or the local file. */
  names: JourneyNames | null;
  /** Set when the live source failed and the committed snapshot is shown instead. */
  fallback: string | null;
}

/** The page's data, loaded once per request. */
export const getJourney = cache(async (): Promise<JourneyData> => {
  if (journeySourceId() === "live") {
    try {
      const r = await loadLiveCached(lastFullWeekEnd(journeyToday(todayCairo())));
      return { snapshot: r.snapshot, source: "live", names: r.names, fallback: null };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error(`Journey live refresh failed, showing the committed snapshot: ${msg}`);
      return { snapshot: await snapshotProvider.load(), source: "snapshot", names: getJourneyNames(), fallback: msg };
    }
  }
  const p = journeyProvider();
  return { snapshot: await p.load(), source: p.id, names: getJourneyNames(), fallback: null };
});

// ---------------------------------------------------------------------------------------------
// Real names (D-05, owner decision D-23): the snapshot keeps keys; names come from the live query, or
// JOURNEY_NAMES (JSON or base64), or the committed data/journey/names.json.
// ---------------------------------------------------------------------------------------------

export const getJourneyNames = cache((): JourneyNames | null => {
  const fromEnv = process.env.JOURNEY_NAMES;
  try {
    if (fromEnv) return JSON.parse(fromEnv.trim().startsWith("{") ? fromEnv : Buffer.from(fromEnv, "base64").toString("utf8")) as JourneyNames;
    for (const f of ["names.json", "names.local.json"]) {
      const file = path.join(DATA_DIR, f);
      if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as JourneyNames;
    }
  } catch {
    // A broken names value must not take the page down: fall back to masked labels.
  }
  return null;
});
