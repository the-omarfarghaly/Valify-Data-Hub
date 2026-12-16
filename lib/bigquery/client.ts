import "server-only";
import { BigQuery, type Query } from "@google-cloud/bigquery";
import { fixtureDir, fixtureKey, readFixture } from "./fixtures";

/**
 * The single read-only BigQuery client for Product Pulse.
 *
 * - Runs on the server only ("server-only" import makes a client bundle fail to build).
 * - Credentials come from GOOGLE_SERVICE_ACCOUNT_KEY (raw JSON or base64 JSON). Never commit them.
 *   Two kinds of JSON work:
 *     1. A service account key ("type": "service_account"). Preferred, needs an IAM admin to create.
 *     2. A personal Google login ("type": "authorized_user"), from
 *        `gcloud auth application-default login`. Queries then run as that person, with their access.
 *        Current setup (2026-11-29): the project owner cannot create a service account.
 * - Only SELECT / WITH statements are accepted. The identity should also have read-only roles only,
 *   so this guard is a second line.
 * - Every query is parameterized and capped by maximumBytesBilled.
 */

const PROJECT_ID = process.env.BQ_PROJECT_ID ?? "valify-cloud";
const LOCATION = process.env.BQ_LOCATION ?? "europe-west1";
// Cost guard. The Service Performance query scans about 1.8 GB (verified 2026-11-29), because the
// source tables are not partitioned. 5 GB leaves room without allowing a meta_data scan (about 16 GB).
const MAX_BYTES_BILLED = process.env.BQ_MAX_BYTES_BILLED ?? String(5 * 1024 ** 3);

let client: BigQuery | null = null;

function readCredentials(): Record<string, unknown> {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!raw) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_KEY is not set. Add the credential JSON (service account or authorized_user, raw or base64) to .env.local or the Vercel project settings.",
    );
  }
  const text = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
  return JSON.parse(text) as Record<string, unknown>;
}

function getClient(): BigQuery {
  if (!client) {
    client = new BigQuery({ projectId: PROJECT_ID, location: LOCATION, credentials: readCredentials() });
  }
  return client;
}

const READ_ONLY = /^\s*(--[^\n]*\n\s*)*(select|with)\b/i;
const FORBIDDEN = /\b(insert|update|delete|merge|drop|create|alter|truncate|grant|revoke|call|execute)\b/i;

export function assertReadOnly(sql: string): void {
  // Comments are prose ("first call of the session"); check only the statement itself.
  const code = sql.replace(/--[^\n]*/g, "");
  if (!READ_ONLY.test(sql) || FORBIDDEN.test(code)) {
    throw new Error("Only read-only SELECT queries are allowed.");
  }
}

export type QueryParams = NonNullable<Query["params"]>;

export async function runQuery<T>(sql: string, params: QueryParams): Promise<T[]> {
  assertReadOnly(sql);
  const started = Date.now();
  const id = fixtureKey(sql, params as Record<string, unknown>);
  // Local checks without a credential (never in a production build): see ./fixtures.ts.
  const dir = fixtureDir();
  if (dir) {
    const saved = readFixture<T>(dir, sql, params as Record<string, unknown>);
    console.info(`BigQuery query ${id}: ${saved.length} rows from a local fixture`);
    return saved;
  }
  const [rows] = await getClient().query({
    query: sql,
    params,
    location: LOCATION,
    maximumBytesBilled: MAX_BYTES_BILLED,
    useLegacySql: false,
    labels: { app: "product-pulse" },
  });
  // One line per real BigQuery call (cache hits never reach here): proves Refresh queries again.
  console.info(`BigQuery query ${id}: ${rows.length} rows in ${Date.now() - started} ms`);
  return rows as T[];
}

/** Bytes a query would scan (dry run: billed 0). */
export async function dryRunBytes(sql: string, params: QueryParams): Promise<number> {
  assertReadOnly(sql);
  const [job] = await getClient().createQueryJob({ query: sql, params, location: LOCATION, dryRun: true, useLegacySql: false });
  return Number(job.metadata.statistics.totalBytesProcessed);
}

/**
 * A query with its own byte cap, for the Journey live refresh (decision D-21). Returns the rows and
 * the bytes billed. Use only behind a dry run that checked the cap.
 */
export async function runCappedQuery<T>(sql: string, params: QueryParams, maxBytes: number, page: string): Promise<{ rows: T[]; billed: number }> {
  assertReadOnly(sql);
  const [job] = await getClient().createQueryJob({
    query: sql,
    params,
    location: LOCATION,
    maximumBytesBilled: String(maxBytes),
    useLegacySql: false,
    labels: { app: "product-pulse", page },
  });
  const [rows] = await job.getQueryResults({ autoPaginate: true });
  const [meta] = await job.getMetadata();
  return { rows: rows as T[], billed: Number(meta.statistics?.query?.totalBytesBilled ?? 0) };
}

export const TABLES = {
  transaction: `\`${PROJECT_ID}.valifyanalytics.public_transaction\``,
} as const;
