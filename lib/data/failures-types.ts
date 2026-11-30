/** Types shared by the Failures data functions, the pure compute module and client components. */
import type { CategoryId } from "@/config/error-categories";
import type { DateRange, Environment } from "./service-performance-types";

/** One distinct combination of the raw failure keys returned by the query. */
export interface FailureSignature {
  failed: boolean;
  /** error_codes is not '{}'. null for successful rows. */
  hasText: boolean | null;
  code: string | null;
  failureCode: string | null;
  /** ml_errors names an iScore interface error. Only a flag; the text is never read into the app. */
  iscoreError: boolean | null;
  mlCode: string | null;
  /** Stored value for ML 804 (structure_fault), 801 (name) and 816 (failed_checks). */
  mlValue: string | null;
}

/**
 * Compact, cacheable result of the single Failures query (Next.js caps a cache entry at 2 MB).
 * Each row is [dayIndex, serviceIndex, clientIndex, signatureIndex, transactions].
 */
export interface FailureBase {
  environment: Environment;
  current: DateRange;
  previous: DateRange;
  days: string[];
  services: string[];
  clients: string[];
  signatures: FailureSignature[];
  rows: [number, number, number, number, number][];
  queriedAt: string;
}

export interface FailureFilters {
  service?: string;
  category?: CategoryId;
}

/** Worse / Better / No change, judged on rate (see config/thresholds.ts failureThresholds.rateChange). */
export type ChangeStatus = "worse" | "better" | "no_change" | "too_few" | "no_previous";

/** (current rate - previous rate) / previous rate * 100, rounded to 1 decimal. null when not computable. */
export type RateChangePct = number | null;

export interface PeriodCount {
  count: number;
  /** count / transactions in the services where it occurs. null when there were no transactions. */
  rate: number | null;
}

export interface CategorySummary {
  category: CategoryId;
  current: PeriodCount;
  previous: PeriodCount;
  /** Share of all failures in the current period, 0 to 1. */
  share: number;
  change: ChangeStatus;
  rateChangePct: RateChangePct;
}

export interface FailureSummary {
  environment: Environment;
  current: DateRange;
  previous: DateRange;
  transactions: { current: number; previous: number };
  failures: { current: PeriodCount; previous: PeriodCount; change: ChangeStatus; rateChangePct: RateChangePct };
  /** Failures that carry a reason (any category except "no_code"), 0 to 1. null with no failures. */
  withReasonShare: { current: number | null; previous: number | null };
  categories: CategorySummary[];
  queriedAt: string;
}

export type ClientPattern = "many_clients_same_day" | "only_one_client_uses_service" | "mostly_one_client" | "several_clients";

export interface ErrorLogRow {
  key: string;
  code: string | null;
  reason: string;
  category: CategoryId;
  note?: string;
  services: string[];
  current: PeriodCount;
  previous: PeriodCount;
  /** Share of all failures in the current period, 0 to 1. */
  share: number;
  change: ChangeStatus;
  rateChangePct: RateChangePct;
  clientsAffected: number;
  /** Clients with any transaction in the code's services in the current period. */
  clientsUsingServices: number;
  topClient: { name: string; count: number; share: number } | null;
  pattern: ClientPattern;
  /** Days on which at least `minClients` clients rose together (pattern many_clients_same_day). */
  sameDayRiseDays: string[];
}

export interface ErrorLog {
  rows: ErrorLogRow[];
  totalFailures: number;
}

export interface ClientErrorRow {
  client: string;
  key: string;
  code: string | null;
  reason: string;
  category: CategoryId;
  count: number;
  previousCount: number;
  /** count / client's transactions in the services where this code occurs. */
  clientRate: number | null;
  /** all failures with this code / all transactions in the same services. */
  overallRate: number | null;
  /** clientRate / overallRate. */
  ratio: number | null;
  higherThanOthers: boolean;
}

export interface ClientErrorLog {
  rows: ClientErrorRow[];
  clients: string[];
}

export interface CodeDetail {
  key: string;
  code: string | null;
  reason: string;
  category: CategoryId;
  note?: string;
  /** Every day of the current period, with the count for the same day offset in the previous period. */
  daily: { day: string; count: number; previousDay: string; previousCount: number }[];
  clients: { client: string; count: number; share: number; clientRate: number | null }[];
  services: { service: string; count: number; share: number }[];
  /** Internal ml_errors codes on these rows (current period), as stored. */
  mlDetail: { service: string; mlCode: string; mlValue: string | null; count: number }[];
}
