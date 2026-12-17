/**
 * Client signals and status. Each signal is a small pure function that returns a Signal or null;
 * the UI only shows `sentence` and `severity`, so a new signal is one more entry in SIGNALS.
 * Thresholds come from clients.config.ts. Sentences follow the page's wording rules (full phrases,
 * direction and comparison, no abbreviations).
 */
import { daysInRange } from "@/lib/dates";
import { clientsConfig as cfg } from "./clients.config";
import { formatPercent } from "./format";
import { comparisonPhrase } from "./range";

export type Severity = "risk" | "watch";

export interface Signal {
  id: string;
  label: string;
  severity: Severity;
  sentence: string;
}

export type ClientStatus = "churned" | "stage_only" | "at_risk" | "declining" | "healthy" | "new" | "not_enough_data";

export const STATUS_LABEL: Record<ClientStatus, string> = {
  churned: "Churned",
  stage_only: "Stage only",
  at_risk: "At risk",
  declining: "Declining",
  healthy: "Healthy",
  new: "New",
  not_enough_data: "Not enough data",
};

export interface ClientFacts {
  previous: { calls: number; successful: number };
  current: { calls: number; successful: number };
  /** Last Cairo day with a call, up to the end of the selected range. */
  lastActiveDay: string | null;
  rangeEnd: string;
  /** Days in the selected range (and in the previous period). */
  days: number;
  /** A service name when the facts are for one service of a client (Client Profile). */
  subject?: string;
}

export type SignalFn = (f: ClientFacts) => Signal | null;

const rate = (p: { calls: number; successful: number }) => (p.successful / p.calls) * 100;

/** Change in percentage points, rounded as shown (2 decimals), so the wording and the rule agree. */
export const pointsChange = (now: number, before: number) => Math.round((now - before) * 100) / 100;

const daysSince = (f: ClientFacts) => (f.lastActiveDay ? daysInRange({ start: f.lastActiveDay, end: f.rangeEnd }) - 1 : 0);

/** No traffic for `silentDays` days or more before the end of the range, after being active. */
export const goneSilent: SignalFn = (f) => {
  if (!f.lastActiveDay) return null;
  const days = daysSince(f);
  if (days < cfg.silentDays) return null;
  return f.subject
    ? { id: "goneSilent", label: "Service stopped", severity: "risk", sentence: `No traffic for ${f.subject} in the last ${days} days` }
    : { id: "goneSilent", label: "No traffic", severity: "risk", sentence: `No traffic for ${days} days` };
};

/** Calls down `volumeDropWatch`% or more: watch; `volumeDropRisk`% or more: risk. */
export const volumeDrop: SignalFn = (f) => {
  const drop = ((f.previous.calls - f.current.calls) / f.previous.calls) * 100;
  if (drop < cfg.volumeDropWatch) return null;
  return {
    id: "volumeDrop",
    label: "Volume dropped",
    severity: drop >= cfg.volumeDropRisk ? "risk" : "watch",
    sentence: `Volume${f.subject ? ` for ${f.subject}` : ""} dropped ${formatPercent(drop)} compared with ${comparisonPhrase(f.days)}`,
  };
};

/**
 * Success rate down `qualityDropPts` points or more. Judged as shown (2 decimals), and only with at
 * least `minPrevVolume` calls in the selected range too, as on Service Performance.
 */
export const qualityDrop: SignalFn = (f) => {
  if (f.current.calls < cfg.minPrevVolume) return null;
  const before = rate(f.previous);
  const now = rate(f.current);
  if (pointsChange(now, before) > -cfg.qualityDropPts) return null;
  return {
    id: "qualityDrop",
    label: "Success rate dropped",
    severity: "risk",
    sentence: `Success rate${f.subject ? ` for ${f.subject}` : ""} dropped from ${formatPercent(before)} to ${formatPercent(now)} compared with ${comparisonPhrase(f.days)}`,
  };
};

/** In display order: when two signals have the same severity, the earlier one is shown first. */
export const SIGNALS: SignalFn[] = [goneSilent, volumeDrop, qualityDrop];

/** Severity order: risk first. */
export const SEVERITY_RANK: Record<Severity, number> = { risk: 0, watch: 1 };

/** Status and signals (strongest first). New and Not enough data are never flagged. */
export function evaluate(f: ClientFacts, signals: SignalFn[] = SIGNALS): { status: ClientStatus; signals: Signal[] } {
  // A client (not a single service) quiet for churnDays or more has churned, whatever its volume.
  const silent = goneSilent(f);
  if (!f.subject && silent && daysSince(f) >= cfg.churnDays) return { status: "churned", signals: [silent] };
  if (f.previous.calls === 0) return { status: "new", signals: [] };
  if (f.previous.calls < cfg.minPrevVolume) return { status: "not_enough_data", signals: [] };
  const found = signals
    .map((fn) => fn(f))
    .filter((s): s is Signal => s !== null)
    .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  const status = found.length === 0 ? "healthy" : found[0].severity === "risk" ? "at_risk" : "declining";
  return { status, signals: found };
}

/** The one sentence explaining a status: on cards, in the status tooltip and on the client page. */
export function statusReason(status: ClientStatus, signals: Signal[], days: number): string {
  if (signals.length > 0) return signals[0].sentence;
  const period = comparisonPhrase(days);
  switch (status) {
    case "new":
      return `No calls in ${period}, so there is nothing to compare.`;
    case "not_enough_data":
      return `Fewer than ${cfg.minPrevVolume} calls in ${period}, too few to compare.`;
    default:
      return `No drop in volume or success rate, and traffic in the last ${cfg.silentDays} days.`;
  }
}
