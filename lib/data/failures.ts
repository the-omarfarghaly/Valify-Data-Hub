import "server-only";
import { cache } from "react";
import { DOCUMENT_VERIFICATION_SERVICE, PROVIDER_ERROR_MARKERS } from "@/config/error-categories";
import { cached, runQuery, TABLES } from "@/lib/bigquery";
import { previousRange } from "@/lib/dates";
import {
  aggregate,
  computeClientErrorLog,
  computeCodeDetail,
  computeErrorLog,
  computeSummary,
} from "@/lib/failures/compute";
import type {
  ClientErrorLog,
  CodeDetail,
  ErrorLog,
  FailureBase,
  FailureFilters,
  FailureSignature,
  FailureSummary,
} from "./failures-types";
import { ENVIRONMENTS, TIMEZONE, type DateRange, type Environment } from "./service-performance-types";

export * from "./failures-types";

/**
 * Failures data. One query per environment and date range, cached for 12 hours; every data
 * function below is computed from it in lib/failures/compute.ts.
 *
 * Source: valify-cloud.valifyanalytics.public_transaction. Columns read: environment, time, status,
 * error_codes, ml_errors, organization_name, service_name. Dry run 2026-11-30: 2.66 GB whatever
 * the range (the table is not partitioned). meta_data is never read (13.7 GB).
 *
 * Returns one row per day, service, client and distinct failure key, with a count. Successful
 * transactions collapse into one key per day, service and client, so totals (the rate
 * denominators) come from the same query.
 *
 * ml_errors is never returned as text: only the failure_code (document_verification), a true/false
 * iScore flag, the first internal "code" number and, for ML 804, 801 and 816, the short stored value
 * (structure_fault, document type, failed_checks). iScore payloads hold
 * national ID numbers.
 */
const ISCORE = PROVIDER_ERROR_MARKERS.iscore;

export const FAILURES_SQL = `
WITH bounds AS (
  SELECT
    cur_start,
    cur_end,
    DATE_SUB(cur_start, INTERVAL DATE_DIFF(cur_end, cur_start, DAY) + 1 DAY) AS prev_start,
    DATE_SUB(cur_start, INTERVAL 1 DAY) AS prev_end
  FROM (SELECT DATE(@start_date) AS cur_start, DATE(@end_date) AS cur_end)
),
tx AS (
  SELECT
    t.service_name AS service,
    t.organization_name AS client,
    NOT t.status AS failed,
    DATE(SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(t.time, 1, 19), 'UTC'), @tz) AS d,
    IF(t.status, NULL, t.error_codes != '{}') AS has_text,
    IF(t.status, NULL, REGEXP_EXTRACT(t.error_codes, r'^"?\\s*(\\d{3,5})')) AS code,
    IF(t.status OR t.service_name != @dv_service, NULL,
       JSON_EXTRACT_SCALAR(t.ml_errors, '$.core_bridge.failure_code')) AS failure_code,
    IF(t.status OR t.service_name != @iscore_service, NULL, t.ml_errors LIKE @iscore_like) AS iscore_error,
    IF(t.status OR t.service_name = @dv_service, NULL,
       REGEXP_EXTRACT(t.ml_errors, r'"code":\\s*(\\d+)')) AS ml_code,
    IF(t.status OR t.service_name = @dv_service, NULL,
       CASE REGEXP_EXTRACT(t.ml_errors, r'"code":\\s*(\\d+)')
         WHEN '804' THEN REGEXP_EXTRACT(t.ml_errors, r'"structure_fault":\\s*"([a-z_]+)"')
         WHEN '801' THEN REGEXP_EXTRACT(t.ml_errors, r'"name":\\s*"([A-Za-z0-9<]{1,4})"')
         WHEN '816' THEN REPLACE(REGEXP_EXTRACT(t.ml_errors, r'"failed_checks":\\s*\\[([^\\]]{0,120})\\]'), '"', '')
       END) AS ml_value
  FROM ${TABLES.transaction} t, bounds b
  WHERE t.environment = @environment
    -- Cheap string pre-filter with one day of margin, then the exact Cairo-date filter below.
    AND SUBSTR(t.time, 1, 10) BETWEEN CAST(DATE_SUB(b.prev_start, INTERVAL 1 DAY) AS STRING)
                                  AND CAST(DATE_ADD(b.cur_end, INTERVAL 1 DAY) AS STRING)
)
SELECT
  CAST(d AS STRING) AS day, service, client, failed, has_text, code, failure_code, iscore_error, ml_code, ml_value,
  COUNT(*) AS n
FROM tx, bounds
WHERE d BETWEEN prev_start AND cur_end
GROUP BY day, service, client, failed, has_text, code, failure_code, iscore_error, ml_code, ml_value
`;

interface RawRow {
  day: string;
  service: string;
  client: string | null;
  failed: boolean;
  has_text: boolean | null;
  code: string | null;
  failure_code: string | null;
  iscore_error: boolean | null;
  ml_code: string | null;
  ml_value: string | null;
  n: number;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_CACHE_BYTES = 2 * 1024 * 1024;

function validate(environment: Environment, range: DateRange): void {
  if (!ENVIRONMENTS.includes(environment)) throw new Error(`Unknown environment: ${environment}`);
  if (!ISO_DATE.test(range.start) || !ISO_DATE.test(range.end)) throw new Error("Dates must be YYYY-MM-DD");
  if (range.start > range.end) throw new Error("Start date must not be after end date");
}

/** Turn raw rows into the compact, indexed form (keeps the cache entry under 2 MB). */
export function compact(raw: RawRow[], environment: Environment, range: DateRange, queriedAt: string): FailureBase {
  const index = <T>(list: T[], map: Map<string, number>, key: string, value: T) => {
    let i = map.get(key);
    if (i === undefined) {
      i = list.length;
      list.push(value);
      map.set(key, i);
    }
    return i;
  };
  const days: string[] = [], services: string[] = [], clients: string[] = [];
  const signatures: FailureSignature[] = [];
  const dm = new Map<string, number>(), sm = new Map<string, number>(), cm = new Map<string, number>(), gm = new Map<string, number>();
  const rows: FailureBase["rows"] = [];
  for (const r of raw) {
    const sig: FailureSignature = {
      failed: Boolean(r.failed),
      hasText: r.has_text,
      code: r.code,
      failureCode: r.failure_code,
      iscoreError: r.iscore_error,
      mlCode: r.ml_code,
      mlValue: r.ml_value,
    };
    rows.push([
      index(days, dm, r.day, r.day),
      index(services, sm, r.service, r.service),
      index(clients, cm, r.client ?? "", r.client ?? ""),
      index(signatures, gm, JSON.stringify(sig), sig),
      Number(r.n),
    ]);
  }
  return { environment, current: range, previous: previousRange(range), days, services, clients, signatures, rows, queriedAt };
}

async function queryFailureBase(environment: Environment, range: DateRange): Promise<FailureBase> {
  validate(environment, range);
  const raw = await runQuery<RawRow>(FAILURES_SQL, {
    environment,
    start_date: range.start,
    end_date: range.end,
    tz: TIMEZONE,
    dv_service: DOCUMENT_VERIFICATION_SERVICE,
    iscore_service: ISCORE.service,
    iscore_like: ISCORE.sqlLike,
  });
  const base = compact(raw, environment, range, new Date().toISOString());
  const size = JSON.stringify(base).length;
  if (size > MAX_CACHE_BYTES) {
    console.warn(`Failures result is ${size} bytes, over the 2 MB cache limit; it will not be cached.`);
  }
  return base;
}

const cachedQuery = cached("failures:v1", queryFailureBase, ["failures"]);

// Dedupe within one request. Keyed by primitives.
const perRequest = cache((environment: Environment, start: string, end: string) => cachedQuery(environment, { start, end }));

/** Raw compact data for one environment and range. Every function below derives from it. */
export function getFailureBase(environment: Environment, range: DateRange): Promise<FailureBase> {
  return perRequest(environment, range.start, range.end);
}

const aggregated = cache(async (environment: Environment, start: string, end: string, service: string) =>
  aggregate(await getFailureBase(environment, { start, end }), { service: service || undefined }),
);

function agg(environment: Environment, range: DateRange, filters: FailureFilters) {
  return aggregated(environment, range.start, range.end, filters.service ?? "");
}

/** Total failures, share with a reason, and each category, for the range and the previous equal range. */
export async function getFailureSummary(environment: Environment, range: DateRange, filters: FailureFilters = {}): Promise<FailureSummary> {
  return computeSummary(await agg(environment, range, filters));
}

/** Error log across all clients, one row per code (or split reason), sorted by count. */
export async function getErrorLog(environment: Environment, range: DateRange, filters: FailureFilters = {}): Promise<ErrorLog> {
  return computeErrorLog(await agg(environment, range, filters), filters);
}

/** Per client and code: count, client rate, overall rate and ratio, sorted by ratio. */
export async function getClientErrorLog(environment: Environment, range: DateRange, filters: FailureFilters = {}): Promise<ClientErrorLog> {
  return computeClientErrorLog(await agg(environment, range, filters), filters);
}

/** One code (or split reason): daily trend against the previous period, clients, services, ml detail. */
export async function getCodeDetail(
  environment: Environment,
  range: DateRange,
  key: string,
  filters: FailureFilters = {},
): Promise<CodeDetail | null> {
  return computeCodeDetail(await agg(environment, range, filters), key);
}
