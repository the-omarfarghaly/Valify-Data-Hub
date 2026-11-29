import "server-only";
import { BigQuery, type Query } from "@google-cloud/bigquery";

/**
 * The single read-only BigQuery client for Product Pulse.
 *
 * - Runs on the server only ("server-only" import makes a client bundle fail to build).
 * - Credentials come from GOOGLE_SERVICE_ACCOUNT_KEY (raw JSON or base64 JSON). Never commit the key.
 * - Only SELECT / WITH statements are accepted. The service account should also be granted
 *   read-only roles (BigQuery Data Viewer + BigQuery Job User), so this guard is a second line.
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
      "GOOGLE_SERVICE_ACCOUNT_KEY is not set. Add the service account JSON (raw or base64) to .env.local or the Vercel project settings.",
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
  if (!READ_ONLY.test(sql) || FORBIDDEN.test(sql)) {
    throw new Error("Only read-only SELECT queries are allowed.");
  }
}

export type QueryParams = NonNullable<Query["params"]>;

export async function runQuery<T>(sql: string, params: QueryParams): Promise<T[]> {
  assertReadOnly(sql);
  const [rows] = await getClient().query({
    query: sql,
    params,
    location: LOCATION,
    maximumBytesBilled: MAX_BYTES_BILLED,
    useLegacySql: false,
    labels: { app: "product-pulse" },
  });
  return rows as T[];
}

export const TABLES = {
  transaction: `\`${PROJECT_ID}.valifyanalytics.public_transaction\``,
} as const;
