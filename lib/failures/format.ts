/** Formatting and the literal wording used on the Failures page. Pure, safe for client components. */
import { CATEGORY_BY_ID, type CategoryId } from "@/config/error-categories";
import { failureThresholds as t } from "@/config/thresholds";
import type { ChangeStatus, ClientPattern } from "@/lib/data/failures-types";

const intFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const fmtInt = (n: number) => intFmt.format(Math.round(n));

/** Share or rate (0 to 1) as a percentage. Small values keep two significant decimals. */
export function fmtPct(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "Not available";
  const pct = v * 100;
  if (pct === 0) return "0%";
  if (pct < 0.1) return `${pct.toFixed(3)}%`;
  if (pct < 10) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(1)}%`;
}

export function fmtRatio(v: number | null): string {
  return v === null || !Number.isFinite(v) ? "Not available" : `${v.toFixed(1)} times`;
}

export const STATUS_WORD: Record<ChangeStatus, string> = {
  worse: "Worse",
  better: "Better",
  no_change: "No change",
  too_few: "Too few to compare",
  no_previous: "No earlier data",
};

/** Maps a change status to the shared status icon and colors. */
export const STATUS_ICON: Record<ChangeStatus, "red" | "green" | "steady" | "none"> = {
  worse: "red",
  better: "green",
  no_change: "steady",
  too_few: "none",
  no_previous: "none",
};

/** "Rate up 25.0% vs previous 30 days", in literal words. */
export function rateChangeText(status: ChangeStatus, pct: number | null, days: number): string {
  const vs = `vs previous ${days} ${days === 1 ? "day" : "days"}`;
  if (status === "too_few") return `Fewer than ${t.rateChange.minCount} failures in both periods`;
  if (status === "no_previous" || pct === null) return `No rate for the previous ${days} ${days === 1 ? "day" : "days"}`;
  if (pct === 0) return `Rate unchanged ${vs}`;
  return `Rate ${pct > 0 ? "up" : "down"} ${Math.abs(pct).toFixed(1)}% ${vs}`;
}

export const PATTERN_LABEL: Record<ClientPattern, string> = {
  only_one_client_uses_service: "Only one client uses this service",
  many_clients_same_day: "Many clients on the same day",
  mostly_one_client: "Mostly one client",
  several_clients: "Several clients",
};

export const categoryLabel = (c: CategoryId) => CATEGORY_BY_ID[c].label;

/** "4201 Incorrect or unsupported document type": a code is never shown without its reason. */
export const codeAndReason = (code: string | null, reason: string) => (code ? `${code} ${reason}` : reason);

/** One-line definitions, opened next to each label. Values come from config/thresholds.ts. */
export const DEFINITIONS = {
  failedTransactions:
    "Count of transactions with status = false in the period, excluding legacy ValificationErrorCodes values and 4 junk rows.",
  withReason: "Failed transactions in any category except \"Failed with no error code\", as a % of all failed transactions.",
  count: "Failed transactions with this code (or reason) in the period.",
  share: "This count divided by all failed transactions in the period, in %.",
  rateChange: `Change in the code's rate against the previous period of the same length, in %. Worse means up ${t.rateChange.relativePct}% or more, Better means down ${t.rateChange.relativePct}% or more, with at least ${t.rateChange.minCount} failures in one of the periods.`,
  clientsAffected: "Number of clients with at least one failure with this code in the period.",
  clientPattern: `Only one client uses this service: one client had transactions in the code's services. Many clients on the same day: on one day, ${t.manyClientsSameDay.minClients} or more clients each had at least ${t.manyClientsSameDay.minDailyCount} failures and at least ${t.manyClientsSameDay.riseFactor} times their daily average in the previous period. Mostly one client: one client has ${t.mostlyOneClient.minShare * 100}% or more of the failures.`,
  clientRate: "The client's failures with this code divided by the client's transactions in the services where the code occurred (selected or previous period), in %.",
  overallRate: "All failures with this code divided by all transactions in the same services, in %.",
  ratio: `Client rate divided by overall rate. "Higher than other clients" means ${t.higherThanOthers.minRatio.toFixed(1)} times or more, with at least ${t.higherThanOthers.minCount} failures for that client and code.`,
  categoryRate: "Rate for a category: its failures divided by all transactions in the period (in the service filter, if set).",
} as const;

export type DefinitionKey = keyof typeof DEFINITIONS;
