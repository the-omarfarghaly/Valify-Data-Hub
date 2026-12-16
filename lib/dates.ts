/** Date helpers. All dates are YYYY-MM-DD calendar days in Africa/Cairo. */
import type { DateRange } from "@/lib/data/service-performance-types";

const DAY_MS = 86_400_000;
const TZ = "Africa/Cairo";

const toMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * Today in Cairo. Outside production builds PP_TODAY (YYYY-MM-DD) pins it, so the verify skill's
 * saved fixtures keep matching the default ranges after midnight.
 */
export function todayCairo(now: Date = new Date(), env: Record<string, string | undefined> = process.env): string {
  if (env.NODE_ENV !== "production" && isIsoDate(env.PP_TODAY)) return env.PP_TODAY;
  return cairoDate(now.toISOString());
}

/** The Cairo calendar day (YYYY-MM-DD) of a UTC timestamp. */
export function cairoDate(isoTimestamp: string): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(isoTimestamp));
}

export function addDays(iso: string, days: number): string {
  return toIso(toMs(iso) + days * DAY_MS);
}

export function daysInRange(range: DateRange): number {
  return Math.round((toMs(range.end) - toMs(range.start)) / DAY_MS) + 1;
}

/** Same arithmetic as the SQL: same length, ending the day before the selected start. */
export function previousRange(range: DateRange): DateRange {
  const days = daysInRange(range);
  return { start: addDays(range.start, -days), end: addDays(range.start, -1) };
}

/** The last `days` complete days, ending yesterday (Cairo). */
export function lastCompleteDays(days: number, today: string): DateRange {
  const end = addDays(today, -1);
  return { start: addDays(end, -(days - 1)), end };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDay(iso: string, withYear = true): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}${withYear ? ` ${y}` : ""}`;
}

/** "30 Oct to 28 Nov 2026", or "2 Dec 2019 to 1 Jan 2020" across years, or "28 Nov 2026" for one day. */
export function formatRange(range: DateRange): string {
  if (range.start === range.end) return formatDay(range.start);
  const sameYear = range.start.slice(0, 4) === range.end.slice(0, 4);
  return `${formatDay(range.start, !sameYear)} to ${formatDay(range.end)}`;
}

/** "29 Nov 2026 at 11:30" in Cairo time. */
export function formatCairoDateTime(isoTimestamp: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(isoTimestamp));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")} at ${get("hour")}:${get("minute")}`;
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && toIso(toMs(value)) === value;
}
