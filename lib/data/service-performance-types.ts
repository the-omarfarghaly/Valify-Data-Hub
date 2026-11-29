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
