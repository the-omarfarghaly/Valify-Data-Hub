/**
 * Journey filters, kept in the URL so any view can be shared as a link.
 *
 *   ?env=production|stage            default production
 *   &period=1w|4w|custom             default 4w (decision D-06: last 4 full weeks)
 *   &from=YYYY-MM-DD&to=YYYY-MM-DD   only with period=custom; snapped to whole weeks of the snapshot
 *   &source=all|app|server           default all
 *   &open=<row id>                   the opened row (one at a time)
 *
 * Periods are whole Monday-to-Sunday weeks (Cairo), because the data is weekly. The comparison is
 * the same number of weeks just before. Invalid or missing values fall back to the defaults.
 */
import type { Env } from "./types";

export const JOURNEY_PRESETS = [
  { id: "1w", label: "Last full week", weeks: 1 },
  { id: "4w", label: "Last 4 weeks", weeks: 4 },
] as const;

export type JourneyPeriodId = (typeof JOURNEY_PRESETS)[number]["id"] | "custom";
export type SourceFilter = "all" | "app" | "server";

export const SOURCE_OPTIONS: { id: SourceFilter; label: string }[] = [
  { id: "all", label: "All clients" },
  { id: "app", label: "SDK + API" },
  { id: "server", label: "API only" },
];

export const JOURNEY_DEFAULTS = { env: "production" as Env, period: "4w" as JourneyPeriodId, source: "all" as SourceFilter };

/** Indexes into `weeks` (inclusive). `prev` is null when the snapshot has no earlier weeks for it. */
export interface WeekSpan {
  from: number;
  to: number;
}

export interface JourneyFilters {
  env: Env;
  period: JourneyPeriodId;
  cur: WeekSpan;
  prev: WeekSpan | null;
  source: SourceFilter;
  open: string | null;
  /** ?client=: show only this client's rows (matched as one client across its account names). */
  client: string | null;
}

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ROW_ID = /^[a-z0-9-]{1,40}$/;

/** The span of the same length just before `cur`, or null if the snapshot does not reach back that far. */
export function previousSpan(cur: WeekSpan): WeekSpan | null {
  const len = cur.to - cur.from + 1;
  return cur.from - len >= 0 ? { from: cur.from - len, to: cur.from - 1 } : null;
}

/** Snap a custom date range to the snapshot weeks it overlaps. Returns null if it overlaps none. */
export function snapToWeeks(weeks: readonly string[], from: string, to: string): WeekSpan | null {
  if (!weeks.length || from > to) return null;
  const sunday = (w: string) => new Date(Date.parse(`${w}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
  const idx = weeks.map((w, i) => ({ i, w, end: sunday(w) })).filter((x) => x.end >= from && x.w <= to);
  return idx.length ? { from: idx[0].i, to: idx[idx.length - 1].i } : null;
}

export function parseJourneyFilters(params: Params, weeks: readonly string[]): JourneyFilters {
  const envP = one(params.env);
  const env: Env = envP === "stage" ? "stage" : "production";
  const sourceP = one(params.source);
  const source: SourceFilter = sourceP === "app" || sourceP === "server" ? sourceP : "all";
  const openP = one(params.open);
  const open = openP && ROW_ID.test(openP) ? openP : null;
  const clientP = one(params.client)?.trim();
  const client = clientP && clientP.length <= 100 ? clientP : null;
  const last = weeks.length - 1;

  const periodP = one(params.period);
  if (periodP === "custom") {
    const from = one(params.from);
    const to = one(params.to);
    if (from && to && DATE.test(from) && DATE.test(to)) {
      const cur = snapToWeeks(weeks, from, to);
      if (cur) return { env, period: "custom", cur, prev: previousSpan(cur), source, open, client };
    }
  }
  const preset = JOURNEY_PRESETS.find((p) => p.id === periodP) ?? JOURNEY_PRESETS.find((p) => p.id === JOURNEY_DEFAULTS.period)!;
  const cur = { from: Math.max(0, last - preset.weeks + 1), to: last };
  return { env, period: preset.id, cur, prev: previousSpan(cur), source, open, client };
}

/** URL query for a set of filters. Defaults are left out so links stay short. */
export function journeyQuery(
  f: { env: Env; period: JourneyPeriodId; source: SourceFilter; open?: string | null; from?: string; to?: string; client?: string | null },
): string {
  const q = new URLSearchParams();
  if (f.env !== JOURNEY_DEFAULTS.env) q.set("env", f.env);
  if (f.period !== JOURNEY_DEFAULTS.period) q.set("period", f.period);
  if (f.period === "custom" && f.from && f.to) {
    q.set("from", f.from);
    q.set("to", f.to);
  }
  if (f.source !== JOURNEY_DEFAULTS.source) q.set("source", f.source);
  if (f.open) q.set("open", f.open);
  if (f.client) q.set("client", f.client);
  const s = q.toString();
  return s ? `?${s}` : "";
}

/** First and last day of a span, for display and for custom links. */
export function spanDates(weeks: readonly string[], span: WeekSpan): { start: string; end: string } {
  const end = new Date(Date.parse(`${weeks[span.to]}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
  return { start: weeks[span.from], end };
}
