import "server-only";
import { cached, runQuery, TABLES } from "@/lib/bigquery";

/**
 * Service Performance data.
 *
 * Source: valify-cloud.valifyanalytics.public_transaction (one row per API call).
 * - volume       = number of calls (rows)
 * - success rate = calls with status = true / all calls. status is a real BOOLEAN in this table
 *                  and was never NULL in 2026-08-31 to 2026-11-28 (both environments).
 * - day boundary = Africa/Cairo. `time` is a UTC string in two formats:
 *                  "2026-11-28 12:07:47.018957+00:" and "2026-11-19 20:19:35+00:00".
 *                  SUBSTR(time, 1, 19) parses both.
 * - previous range = the same number of days, ending the day before the selected start.
 *
 * Caveat: for liveness_detection and document_verification, status = true is API success,
 * not a pass/approve verdict (see docs/bigquery-kb.md, Table 3 gotchas).
 */

export const ENVIRONMENTS = ["production", "stage"] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

export const TIMEZONE = "Africa/Cairo";

export interface DateRange {
  /** Inclusive, YYYY-MM-DD, Cairo date */
  start: string;
  /** Inclusive, YYYY-MM-DD, Cairo date */
  end: string;
}

export interface PeriodStats {
  calls: number;
  successful: number;
  /** successful / calls, 0 to 1. null when there were no calls. */
  successRate: number | null;
}

export interface ServicePerformanceRow {
  service: string;
  current: PeriodStats;
  previous: PeriodStats;
}

export interface ServicePerformanceResult {
  environment: Environment;
  timezone: typeof TIMEZONE;
  current: DateRange;
  previous: DateRange;
  rows: ServicePerformanceRow[];
  /** ISO timestamp of when BigQuery was queried (cache time, not data time) */
  queriedAt: string;
}

export const SERVICE_PERFORMANCE_SQL = `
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
    t.service_name,
    t.status,
    DATE(SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(t.time, 1, 19), 'UTC'), @tz) AS d
  FROM ${TABLES.transaction} t, bounds b
  WHERE t.environment = @environment
    -- Cheap string pre-filter with one day of margin, then the exact Cairo-date filter below.
    AND SUBSTR(t.time, 1, 10) BETWEEN CAST(DATE_SUB(b.prev_start, INTERVAL 1 DAY) AS STRING)
                                  AND CAST(DATE_ADD(b.cur_end, INTERVAL 1 DAY) AS STRING)
)
SELECT
  service_name AS service,
  COUNTIF(d BETWEEN cur_start AND cur_end) AS calls_current,
  COUNTIF(status AND d BETWEEN cur_start AND cur_end) AS ok_current,
  COUNTIF(d BETWEEN prev_start AND prev_end) AS calls_previous,
  COUNTIF(status AND d BETWEEN prev_start AND prev_end) AS ok_previous,
  CAST(prev_start AS STRING) AS prev_start,
  CAST(prev_end AS STRING) AS prev_end
FROM tx, bounds
WHERE d BETWEEN prev_start AND cur_end
GROUP BY service, prev_start, prev_end
ORDER BY calls_current DESC, service
`;

interface RawRow {
  service: string;
  calls_current: number;
  ok_current: number;
  calls_previous: number;
  ok_previous: number;
  prev_start: string;
  prev_end: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function validate(environment: Environment, range: DateRange): void {
  if (!ENVIRONMENTS.includes(environment)) throw new Error(`Unknown environment: ${environment}`);
  if (!ISO_DATE.test(range.start) || !ISO_DATE.test(range.end)) throw new Error("Dates must be YYYY-MM-DD");
  if (range.start > range.end) throw new Error("Start date must not be after end date");
}

function stats(calls: number, successful: number): PeriodStats {
  return { calls, successful, successRate: calls > 0 ? successful / calls : null };
}

/** Same arithmetic as the SQL, so the previous range is known even when no rows come back. */
export function previousRange(range: DateRange): DateRange {
  const day = 86_400_000;
  const start = Date.parse(`${range.start}T00:00:00Z`);
  const end = Date.parse(`${range.end}T00:00:00Z`);
  const days = Math.round((end - start) / day) + 1;
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  return { start: iso(start - days * day), end: iso(start - day) };
}

async function queryServicePerformance(
  environment: Environment,
  range: DateRange,
): Promise<ServicePerformanceResult> {
  validate(environment, range);
  const raw = await runQuery<RawRow>(SERVICE_PERFORMANCE_SQL, {
    environment,
    start_date: range.start,
    end_date: range.end,
    tz: TIMEZONE,
  });
  return {
    environment,
    timezone: TIMEZONE,
    current: range,
    previous: previousRange(range),
    rows: raw.map((r) => ({
      service: r.service,
      current: stats(Number(r.calls_current), Number(r.ok_current)),
      previous: stats(Number(r.calls_previous), Number(r.ok_previous)),
    })),
    queriedAt: new Date().toISOString(),
  };
}

/**
 * Per service, for one environment and date range: volume and success rate for the
 * selected range and the previous equal-length range. Cached for 12 hours.
 */
export const getServicePerformance = cached("service-performance:v1", queryServicePerformance, [
  "service-performance",
]);
