/**
 * Level 2 (full report) numbers for one row. Pure functions over the snapshot.
 */
import { NO_CALL_LABELS, PLATFORM_LABELS, SDK_EXIT_LABELS, SDK_SERVICE_LABELS } from "@/config/journey";
import { serviceLabel } from "@/config/services";
import type { NoCallClass, SdkExitClass } from "./classify";
import type { WeekSpan } from "./period";
import type { AppWeek, EnvSnapshot, GapBucket, RowDef, RowWeek } from "./types";
import { allReasons, sumApp, sumRow, type ReasonItem } from "./view";

export const REPORT_TABS = [
  { id: "steps", label: "Steps and reasons" },
  { id: "trend", label: "Weekly trend" },
  { id: "app", label: "In the app" },
  { id: "back", label: "Came back" },
  { id: "sessions", label: "Sessions" },
] as const;
export type ReportTab = (typeof REPORT_TABS)[number]["id"];

export function parseTab(v: string | string[] | undefined): ReportTab {
  const t = Array.isArray(v) ? v[0] : v;
  return REPORT_TABS.some((x) => x.id === t) ? (t as ReportTab) : "steps";
}

/** Bucket lower edges of the step-time histogram (snapshot_timing.sql). */
const BUCKETS = [0, 1, 2, 3, 5, 8, 13, 20, 30, 45, 60, 90, 120, 180, 300, 600, 1200];

function fmtSecs(s: number): string {
  if (s < 120) return `${s} s`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  return `${Math.round(s / 3600)} h`;
}

/**
 * Median step time as the histogram bin that holds it ("5 to 8 s"). The data is binned, so an exact
 * median is not available.
 */
export function medianRange(hist: Record<string, number> | undefined): string | null {
  if (!hist) return null;
  const total = Object.values(hist).reduce((a, b) => a + b, 0);
  if (!total) return null;
  let acc = 0;
  for (let i = 0; i < BUCKETS.length; i++) {
    acc += hist[String(BUCKETS[i])] ?? 0;
    if (acc >= total / 2) {
      const lo = BUCKETS[i];
      const hi = BUCKETS[i + 1];
      return hi === undefined ? `${fmtSecs(lo)} or more` : `${fmtSecs(lo)} to ${fmtSecs(hi)}`;
    }
  }
  return null;
}

export interface ServiceStats {
  svc: string;
  label: string;
  sessions: number;
  retriedShare: number;
  median: string | null;
  ends: number;
  reasons: ReasonItem[];
}

export function serviceStats(row: RowDef, w: RowWeek): ServiceStats[] {
  const order = [...row.steps, ...Object.keys(w.svc).filter((s) => !row.steps.includes(s)).sort((a, b) => w.svc[b].sessions - w.svc[a].sessions)];
  return order
    .filter((svc) => w.svc[svc])
    .map((svc) => {
      const reasons = allReasons(w, svc);
      return {
        svc,
        label: serviceLabel(svc),
        sessions: w.svc[svc].sessions,
        retriedShare: w.svc[svc].sessions ? w.svc[svc].retried / w.svc[svc].sessions : 0,
        median: medianRange(w.dur[svc]),
        ends: reasons.reduce((a, r) => a + r.n, 0),
        reasons,
      };
    });
}

export interface WeekPoint {
  week: string;
  sessions: number;
  notStarted: number;
  passed: number;
  failed: number;
  stopped: number;
  passedShare: number | null;
}

export function weeklyTrend(env: EnvSnapshot, row: RowDef, weeks: readonly string[]): WeekPoint[] {
  return weeks.map((week, i) => {
    const w = sumRow(env.rowWeeks[row.id], { from: i, to: i }, row.steps.length);
    return {
      week,
      sessions: w?.sessions ?? 0,
      notStarted: w?.notStarted ?? 0,
      passed: w?.passed ?? 0,
      failed: w?.failed ?? 0,
      stopped: w?.stopped ?? 0,
      passedShare: w && w.sessions ? w.passed / w.sessions : null,
    };
  });
}

export interface AppRunRow {
  service: string;
  platform: string;
  runs: number;
  exits: { label: string; n: number; share: number }[];
  lastScreens: { screen: string; n: number }[];
}

export function appRuns(a: AppWeek | null): AppRunRow[] {
  if (!a) return [];
  const out: AppRunRow[] = [];
  for (const [svc, byPlat] of Object.entries(a.logs)) {
    for (const [plat, st] of Object.entries(byPlat)) {
      if (!st || !st.runs) continue;
      out.push({
        service: SDK_SERVICE_LABELS[svc] ?? (svc || "Not named"),
        platform: PLATFORM_LABELS[plat as keyof typeof PLATFORM_LABELS] ?? plat,
        runs: st.runs,
        exits: (Object.entries(st.exits) as [SdkExitClass, number][])
          .filter(([, n]) => n > 0)
          .sort((x, y) => y[1] - x[1])
          .map(([k, n]) => ({ label: SDK_EXIT_LABELS[k], n, share: n / st.runs })),
        lastScreens: Object.entries(st.lastScreen)
          .sort((x, y) => y[1] - x[1])
          .slice(0, 5)
          .map(([screen, n]) => ({ screen, n })),
      });
    }
  }
  return out.sort((x, y) => y.runs - x.runs);
}

export function noCallRows(a: AppWeek | null): { label: string; n: number }[] {
  if (!a) return [];
  return (Object.entries(a.noCall) as [NoCallClass, number][])
    .filter(([, n]) => n > 0)
    .sort((x, y) => y[1] - x[1])
    .map(([k, n]) => ({ label: NO_CALL_LABELS[k], n }));
}

/** Spec S9: last event before a liveness error exit with no reason, top 5. */
export function livenessExits(a: AppWeek | null): { platform: string; key: string; screen: string; n: number }[] {
  if (!a) return [];
  const m = new Map<string, { platform: string; key: string; screen: string; n: number }>();
  for (const e of a.lexit) {
    const k = `${e.platform}|${e.key}|${e.screen}`;
    const cur = m.get(k) ?? { platform: PLATFORM_LABELS[e.platform as "android" | "ios"] ?? e.platform, key: e.key.replace(/^valify_/, ""), screen: e.screen, n: 0 };
    cur.n += e.n;
    m.set(k, cur);
  }
  return [...m.values()].sort((x, y) => y.n - x.n).slice(0, 5);
}

export const GAP_LABELS: Record<GapBucket, string> = {
  overlap: "Next session started before OCR ended",
  "0_60s": "0 to 60 s",
  "1_10m": "1 to 10 min",
  "10_60m": "10 to 60 min",
  "1_24h": "1 to 24 h",
  "1_7d": "1 to 7 days",
  none_7d: "None within 7 days",
};

export function bundleApp(env: EnvSnapshot, bundleKey: string, span: WeekSpan): AppWeek | null {
  return sumApp(env.appWeeks[bundleKey], span);
}
