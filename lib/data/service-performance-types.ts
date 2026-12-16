/** Types and constants shared by the server data function and client components. */

export const ENVIRONMENTS = ["production", "stage"] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

export const TIMEZONE = "Africa/Cairo";

/**
 * First day with data in public_transaction, per environment.
 * Verified 2026-11-29: MIN(SUBSTR(time,1,10)) = 2019-12-02 (production), 2019-09-06 (stage).
 */
export const DATA_START: Record<Environment, string> = {
  production: "2019-12-02",
  stage: "2019-09-06",
};

export interface DateRange {
  /** Inclusive, YYYY-MM-DD, Cairo date */
  start: string;
  /** Inclusive, YYYY-MM-DD, Cairo date */
  end: string;
}

/**
 * The Cairo calendar day of a public_transaction row aliased `t`. `time` is UTC text in three
 * formats; SUBSTR(time, 1, 19) parses all of them (HANDOVER 3.4). Shared by every page query.
 */
export const CAIRO_DAY_SQL = "DATE(SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(t.time, 1, 19), 'UTC'), @tz)";

export interface PeriodStats {
  calls: number;
  successful: number;
  /** successful / calls, 0 to 1. null when there were no calls. */
  successRate: number | null;
}

/** Calls and successful calls (status = true) to the success rate definition used on every page. */
export function periodStats(calls: number, successful: number): PeriodStats {
  return { calls, successful, successRate: calls > 0 ? successful / calls : null };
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
