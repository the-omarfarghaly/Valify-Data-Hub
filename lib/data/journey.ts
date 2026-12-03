import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { cached, runQuery } from "@/lib/bigquery";
import { buildSnapshot, parseClient, parseDur, parseSig, type RawData } from "@/lib/journey/build";
import { readSql } from "@/lib/journey/sql";
import type { Env, EnvSnapshot, JourneyNames, JourneySnapshot } from "@/lib/journey/types";

/**
 * Journey data. One interface, two providers (decision D-07):
 *
 *   JOURNEY_SOURCE=snapshot (default)  reads data/journey/snapshot-<date>.json, made by
 *                                      scripts/journey-snapshot.ts. No BigQuery at runtime.
 *   JOURNEY_SOURCE=summary             reads the weekly summary tables (sql/journey/summary_*.sql)
 *                                      once they exist. A few MB per read, cached for 12 hours.
 *
 * Both return the same JourneySnapshot shape, built by the same code (lib/journey/build.ts), so the
 * page does not change when the source changes. Neither ever reads meta_data or ml_errors.
 */
export interface JourneyProvider {
  readonly id: "snapshot" | "summary";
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

function productBundlesFromEnv(): Set<string> {
  const raw = process.env.JOURNEY_PRODUCT_BUNDLES;
  if (!raw) return new Set();
  try {
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    throw new Error("JOURNEY_PRODUCT_BUNDLES must be a JSON array of bundle names.");
  }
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

export function journeyProvider(): JourneyProvider {
  return process.env.JOURNEY_SOURCE === "summary" ? summaryProvider : snapshotProvider;
}

/** The page's data, loaded once per request. */
export const getJourney = cache(async (): Promise<{ snapshot: JourneySnapshot; source: JourneyProvider["id"] }> => {
  const p = journeyProvider();
  return { snapshot: await p.load(), source: p.id };
});

// ---------------------------------------------------------------------------------------------
// Real names (decision D-05): never committed. JOURNEY_NAMES (JSON) on Vercel, or the git-ignored
// data/journey/names.local.json locally. Without either, the page shows masked labels.
// ---------------------------------------------------------------------------------------------

export const getJourneyNames = cache((): JourneyNames | null => {
  const fromEnv = process.env.JOURNEY_NAMES;
  try {
    if (fromEnv) return JSON.parse(fromEnv.trim().startsWith("{") ? fromEnv : Buffer.from(fromEnv, "base64").toString("utf8")) as JourneyNames;
    const file = path.join(DATA_DIR, "names.local.json");
    if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as JourneyNames;
  } catch {
    // A broken names value must not take the page down: fall back to masked labels.
  }
  return null;
});
