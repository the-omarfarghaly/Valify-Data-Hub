/**
 * Journey snapshot script (decision D-07). Runs the three read-only snapshot queries in sql/journey/,
 * builds the masked weekly snapshot, and writes:
 *   - data/journey/snapshot-<through>.json        committed: keys only, no names, no IDs
 *   - data/journey/reconciliation-<through>.json  committed: numbers checked against the spec
 *   - data/journey/names.local.json               git-ignored: key -> real name (D-05)
 *
 * Input that is not in git: data/journey/product-bundles.local.json, a JSON array of the real bundle
 * names that decision D1 splits into products (spec 5.2: Clients K, J and H). Change it with
 * --product-bundles <file>. The script stops if the file is missing, so a run never silently drops D1.
 *
 * Queries: snapshot_server.sql, snapshot_timing.sql, snapshot_app.sql, snapshot_ocrstop.sql.
 *
 * Usage:
 *   npx tsx scripts/journey-snapshot.ts --through 2026-11-29
 *       Runs the queries with GOOGLE_SERVICE_ACCOUNT_KEY. Each query is dry-run first and refused
 *       above 20 GB; the run stops if the total would pass 80 GB (prompt section 4.4).
 *   npx tsx scripts/journey-snapshot.ts --through 2026-11-29 --from-raw <dir>
 *       Builds from saved query results (server.json, timing.json, app.json, ocrstop.json in the BigQuery REST
 *       "rows[].f[].v" shape), for example results saved from the BigQuery connector.
 *
 * Options: --first-monday (default: 12 weeks before --through), --spec-from, --spec-to (the spec
 * reconciliation window, default 2026-11-02 to 2026-12-01), --out (default data/journey).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BigQuery } from "@google-cloud/bigquery";
import { buildSnapshot, parseClient, parseDur, parseSig, parseTsv, type RawData, type SigRow } from "../lib/journey/build";
import { expectedOrder } from "../lib/journey/classify";
import { readSql, renderSql, SNAPSHOT_SQL_FILES } from "../lib/journey/sql";
import { ENVS, type Env } from "../lib/journey/types";

const GB = 1e9;
const MAX_QUERY_BYTES = 20 * GB;
const MAX_TOTAL_BYTES = 80 * GB;
const DAY = 86_400_000;
const addDays = (iso: string, d: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + d * DAY).toISOString().slice(0, 10);

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

type RestRows = { rows?: { f: { v: string | null }[] }[] };
type Cells = (string | null)[][];

const restToCells = (j: RestRows): Cells => (j.rows ?? []).map((r) => r.f.map((c) => c.v));

/** Query results as cell arrays, in the column order of each SQL file's final SELECT. */
interface QueryCells {
  server: Cells; // part, sig
  timing: Cells; // part, dur, clients, still_open
  app: Cells; // section, part, body
  ocrstop: Cells; // part, body
}

function fromRaw(dir: string): QueryCells {
  const load = (f: string) => restToCells(JSON.parse(readFileSync(join(dir, f), "utf8")) as RestRows);
  return { server: load("server.json"), timing: load("timing.json"), app: load("app.json"), ocrstop: load("ocrstop.json") };
}

async function fromBigQuery(params: Record<string, string>): Promise<{ cells: QueryCells; log: string[] }> {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!raw) throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is not set (or use --from-raw).");
  const credentials = JSON.parse(raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
  const bq = new BigQuery({
    projectId: process.env.BQ_PROJECT_ID ?? "valify-cloud",
    location: process.env.BQ_LOCATION ?? "europe-west1",
    credentials,
  });
  const log: string[] = [];
  const sqls = Object.fromEntries(
    Object.entries(SNAPSHOT_SQL_FILES).map(([k, f]) => [k, renderSql(readSql(f, process.cwd()), params)]),
  ) as Record<keyof QueryCells, string>;

  // Dry runs first: refuse the whole run before spending anything if a limit would be passed.
  let total = 0;
  for (const [k, sql] of Object.entries(sqls)) {
    const [job] = await bq.createQueryJob({ query: sql, dryRun: true, useLegacySql: false });
    const bytes = Number(job.metadata.statistics.totalBytesProcessed);
    log.push(`dry run ${k}: ${(bytes / GB).toFixed(3)} GB`);
    if (bytes > MAX_QUERY_BYTES) throw new Error(`${k} would scan ${(bytes / GB).toFixed(2)} GB, over the 20 GB limit.`);
    total += bytes;
  }
  if (total > MAX_TOTAL_BYTES) throw new Error(`The run would scan ${(total / GB).toFixed(2)} GB, over the 80 GB limit.`);

  const cells = {} as QueryCells;
  for (const [k, sql] of Object.entries(sqls) as [keyof QueryCells, string][]) {
    const [job] = await bq.createQueryJob({
      query: sql,
      useLegacySql: false,
      maximumBytesBilled: String(MAX_QUERY_BYTES),
      labels: { app: "product-pulse", page: "journey-snapshot" },
    });
    const [rows] = await job.getQueryResults({ autoPaginate: true });
    const [meta] = await job.getMetadata();
    log.push(`run ${k}: ${(Number(meta.statistics.query.totalBytesBilled) / GB).toFixed(3)} GB billed`);
    const cols = { server: ["part", "sig"], timing: ["part", "dur", "clients", "still_open"], app: ["section", "part", "body"], ocrstop: ["part", "body"] }[k];
    cells[k] = (rows as Record<string, unknown>[]).map((r) => cols.map((c) => (r[c] == null ? null : String(r[c]))));
  }
  return { cells, log };
}

function toRawData(c: QueryCells): RawData {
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

/** Numbers to check against docs/Journey_Data_Spec.md, from the spec-window rows (keys only). */
function reconcile(raw: RawData, bundleKeys: Record<string, string>) {
  const out: Record<string, unknown> = {};
  for (const e of ENVS) {
    const rows = raw.sig.filter((r) => r.env === e && r.inSpec);
    const sum = (f: (r: SigRow) => boolean) => rows.filter(f).reduce((a, r) => a + r.n, 0);
    const states: Record<string, number> = {};
    for (const r of rows) states[r.state] = (states[r.state] ?? 0) + r.n;
    const byBundle: Record<string, unknown> = {};
    const names = [...new Set(rows.map((r) => r.bundle))];
    for (const b of names) {
      const br = rows.filter((r) => r.bundle === b);
      const withCalls = br.filter((r) => r.started).reduce((a, r) => a + r.n, 0);
      const order = expectedOrder(br.filter((r) => r.started).map((r) => ({ seq: r.seq, state: r.state, n: r.n })));
      const follow = order ? br.filter((r) => r.started && r.seq === order.join(">")).reduce((a, r) => a + r.n, 0) : 0;
      const stopAfterOcr = br.filter((r) => r.started && (r.seq === "ocr" || r.seq === "ocr_conf")).reduce((a, r) => a + r.n, 0);
      byBundle[bundleKeys[b] ?? "?"] = {
        sessions: br.reduce((a, r) => a + r.n, 0),
        withCalls,
        expectedOrder: order,
        followFully: follow,
        followShare: withCalls ? Number(((follow / withCalls) * 100).toFixed(1)) : null,
        onlyOcr: stopAfterOcr,
      };
    }
    const ocr: Record<string, Record<string, number>> = {};
    for (const f of raw.app.ocrstop.filter((f) => f[0] === e && f[3] === "true")) {
      const k = bundleKeys[f[1]] ?? "?";
      const [, , , , ok, ocrOk, hasDevice, gap, nextOcr, n] = f;
      const s = (ocr[k] ??= {});
      const add = (key: string) => (s[key] = (s[key] ?? 0) + Number(n));
      add("stoppedAfterOcr");
      if (ok === "true") add("completeSuccess");
      if (ocrOk !== "true") add("ocrNeverSucceeded");
      if (hasDevice === "true") {
        add("withDevice");
        add(`gap_${gap}`);
        if (gap === "0_60s" || gap === "1_10m") add(nextOcr === "true" ? "next10mOcr" : "next10mOther");
      }
    }
    out[e] = {
      sessions: sum(() => true),
      started: sum((r) => r.started),
      notStarted: sum((r) => !r.started),
      states,
      byBundle,
      ocrStop: ocr,
    };
  }
  return out;
}

async function main() {
  const through = arg("through");
  if (!through || !/^\d{4}-\d{2}-\d{2}$/.test(through)) throw new Error("--through YYYY-MM-DD is required (a Sunday).");
  if (new Date(`${through}T00:00:00Z`).getUTCDay() !== 0) throw new Error("--through must be a Sunday (weeks start on Monday).");
  const firstMonday = arg("first-monday") ?? addDays(through, -83);
  const specFrom = arg("spec-from") ?? "2026-11-02";
  const specTo = arg("spec-to") ?? "2026-12-01";
  const outDir = arg("out") ?? join("data", "journey");
  const rawDir = arg("from-raw");
  const params = {
    start_day: firstMonday,
    end_day: addDays(through, 2),
    data_end: arg("data-end") ?? new Date().toISOString().slice(0, 10),
    spec_from: specFrom,
    spec_to: specTo,
  };

  let cells: QueryCells;
  let log: string[] = [];
  if (rawDir) cells = fromRaw(rawDir);
  else ({ cells, log } = await fromBigQuery(params));
  for (const l of log) console.log(l);

  const raw = toRawData(cells);
  const queriedAt = arg("queried-at") ?? new Date().toISOString();
  const pbFile = arg("product-bundles") ?? join(outDir, "product-bundles.local.json");
  if (!existsSync(pbFile)) throw new Error(`${pbFile} is missing: list the bundles that decision D1 splits into products.`);
  const productBundles = new Set(JSON.parse(readFileSync(pbFile, "utf8")) as string[]);
  const missing = [...productBundles].filter((b) => !raw.sig.some((r) => r.bundle === b));
  if (missing.length) console.warn(`${missing.length} bundle(s) in ${pbFile} have no session in the window.`);
  const { snapshot, names, bundleKeys } = buildSnapshot(raw, { firstMonday, dataThrough: through, queriedAt, productBundles });

  mkdirSync(outDir, { recursive: true });
  const snapFile = join(outDir, `snapshot-${through}.json`);
  writeFileSync(snapFile, JSON.stringify(snapshot));
  writeFileSync(join(outDir, `reconciliation-${through}.json`), JSON.stringify({ params, ...reconcile(raw, bundleKeys) }, null, 2));
  writeFileSync(join(outDir, "names.local.json"), JSON.stringify(names, null, 2));
  console.log(`Wrote ${snapFile} (${snapshot.weeks.length} weeks, ${ENVS.map((e) => `${e}: ${snapshot.env[e].rows.length} rows`).join(", ")}).`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
