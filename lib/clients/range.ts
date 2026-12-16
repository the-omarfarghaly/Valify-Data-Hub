/**
 * Clients Portfolio filters, kept in the URL so every view can be shared:
 *
 *   ?env=production|stage            default production
 *   &range=30d|90d                   default 30d (last complete Cairo days, ending yesterday)
 *   &from=YYYY-MM-DD&to=YYYY-MM-DD   custom range (to may be today, never later)
 *
 * The previous period always has the same length and ends the day before the range starts.
 * Invalid values fall back to the defaults.
 */
import { ENVIRONMENTS, type DateRange, type Environment } from "@/lib/data/service-performance-types";
import { daysInRange, isIsoDate, lastCompleteDays, previousRange, todayCairo } from "@/lib/dates";
import { filtersToQuery } from "@/lib/service-performance/filters";
import { clientsConfig } from "./clients.config";

export const RANGE_PRESETS = [
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "90d", label: "Last 90 days", days: 90 },
] as const;

export type RangePreset = (typeof RANGE_PRESETS)[number]["id"] | "custom";

export interface ClientsFilters {
  env: Environment;
  preset: RangePreset;
  range: DateRange;
  previous: DateRange;
  days: number;
}

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseClientsUrl(params: Params, today: string): ClientsFilters {
  const envP = one(params.env);
  const env: Environment = ENVIRONMENTS.includes(envP as Environment) ? (envP as Environment) : "production";
  const from = one(params.from);
  const to = one(params.to);
  let preset: RangePreset;
  let range: DateRange;
  if (isIsoDate(from) && isIsoDate(to) && from <= to && to <= today) {
    preset = "custom";
    range = { start: from, end: to };
  } else {
    const p = RANGE_PRESETS.find((x) => x.id === one(params.range)) ?? RANGE_PRESETS[0];
    preset = p.id;
    range = lastCompleteDays(p.days, today);
  }
  return { env, preset, range, previous: previousRange(range), days: daysInRange(range) };
}

/** Query string for a filter set, without "?". Defaults are left out so links stay short. */
export function rangeToQuery(f: { env: Environment; preset: RangePreset; range?: DateRange }): string {
  const q = new URLSearchParams();
  if (f.env !== "production") q.set("env", f.env);
  if (f.preset === "custom" && f.range) {
    q.set("from", f.range.start);
    q.set("to", f.range.end);
  } else if (f.preset !== "30d") {
    q.set("range", f.preset);
  }
  return q.toString();
}

/** Importance is measured over the last 90 complete days, independent of the selected range. */
export function tierWindow(today: string): DateRange {
  return lastCompleteDays(clientsConfig.tierDays, today);
}

/** "the previous 30 days", or "the previous day" for a one-day range. */
export function comparisonPhrase(days: number): string {
  return days === 1 ? "the previous day" : `the previous ${days} days`;
}

/**
 * Today in Cairo. Outside production builds PP_TODAY (YYYY-MM-DD) pins it, so the verify skill's
 * saved fixtures keep matching the default ranges after midnight.
 */
export function clientsToday(env: Record<string, string | undefined> = process.env, now = new Date()): string {
  const pinned = env.PP_TODAY;
  if (env.NODE_ENV !== "production" && isIsoDate(pinned)) return pinned;
  return todayCairo(now);
}

/** The Failures page, By client tab, for one account name, with the same environment and dates. */
export function failuresHref(f: Pick<ClientsFilters, "env" | "preset" | "range">, account: string): string {
  const q = new URLSearchParams(
    filtersToQuery({ env: f.env, period: f.preset === "custom" ? "custom" : f.preset === "90d" ? "90" : "30", range: f.range }).replace(/^\?/, ""),
  );
  q.set("tab", "clients");
  q.set("client", account);
  return `/failures?${q.toString()}`;
}
