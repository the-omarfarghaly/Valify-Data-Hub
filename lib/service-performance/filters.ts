/**
 * Service Performance filters, kept in the URL so any view can be shared as a link.
 *
 *   ?env=production|stage           default production
 *   &period=7|30|90|custom          default 30 (the design's default)
 *   &from=YYYY-MM-DD&to=YYYY-MM-DD  only with period=custom
 *
 * Invalid or missing values fall back to the defaults.
 */
import { ENVIRONMENTS, type DateRange, type Environment } from "@/lib/data/service-performance-types";
import { isIsoDate, lastCompleteDays } from "@/lib/dates";

export const PRESETS = [
  { id: "7", label: "7 days", days: 7 },
  { id: "30", label: "30 days", days: 30 },
  { id: "90", label: "90 days", days: 90 },
] as const;

export type PeriodId = (typeof PRESETS)[number]["id"] | "custom";

export const DEFAULT_ENV: Environment = "production";
export const DEFAULT_PERIOD: PeriodId = "30";

export interface Filters {
  env: Environment;
  period: PeriodId;
  range: DateRange;
}

type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseFilters(params: Params, today: string): Filters {
  const envParam = one(params.env);
  const env: Environment = ENVIRONMENTS.includes(envParam as Environment) ? (envParam as Environment) : DEFAULT_ENV;

  const periodParam = one(params.period);
  if (periodParam === "custom") {
    const from = one(params.from);
    const to = one(params.to);
    if (isIsoDate(from) && isIsoDate(to) && from <= to && to <= today) {
      return { env, period: "custom", range: { start: from, end: to } };
    }
  }
  const preset = PRESETS.find((p) => p.id === periodParam) ?? PRESETS.find((p) => p.id === DEFAULT_PERIOD)!;
  return { env, period: preset.id, range: lastCompleteDays(preset.days, today) };
}

/** Build the URL query for a set of filters, leaving out defaults so links stay short. */
export function filtersToQuery(f: { env: Environment; period: PeriodId; range?: DateRange }): string {
  const q = new URLSearchParams();
  if (f.env !== DEFAULT_ENV) q.set("env", f.env);
  if (f.period !== DEFAULT_PERIOD) q.set("period", f.period);
  if (f.period === "custom" && f.range) {
    q.set("from", f.range.start);
    q.set("to", f.range.end);
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}
