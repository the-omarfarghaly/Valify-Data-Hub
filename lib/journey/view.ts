/**
 * Journey view model. Pure functions: snapshot + filters in, numbers and labels for the page out.
 * Every number shown on the page comes from here, and every one is a sum of snapshot counts.
 */
import { CHECK_LABELS } from "@/config/journey";
import { serviceLabel } from "@/config/services";
import { ERROR_CODES } from "@/config/error-categories";
import { journeyThresholds } from "@/config/thresholds";
import type { DecisionCheck, NoCallClass, SdkExitClass } from "./classify";
import type { WeekSpan, SourceFilter } from "./period";
import type { AppWeek, BundleDef, EnvSnapshot, JourneyNames, RowDef, RowWeek } from "./types";

// ---------------------------------------------------------------------------------------------
// Sums over weeks
// ---------------------------------------------------------------------------------------------

function addInto(target: Record<string, number>, src: Record<string, number> | undefined) {
  if (!src) return;
  for (const [k, v] of Object.entries(src)) target[k] = (target[k] ?? 0) + v;
}

/** Sum of a row's weeks in a span. Null when the row has no session in it. */
export function sumRow(weeks: readonly (RowWeek | null)[] | undefined, span: WeekSpan, steps: number): RowWeek | null {
  if (!weeks) return null;
  let out: RowWeek | null = null;
  for (let i = span.from; i <= span.to; i++) {
    const w = weeks[i];
    if (!w) continue;
    out ??= {
      sessions: 0, notStarted: 0, passed: 0, failed: 0, stopped: 0,
      reach: new Array(steps).fill(0), stopAt: new Array(steps + 1).fill(0),
      fullPath: 0, retried: 0, app: { android: 0, ios: 0, both: 0 }, ends: {}, svc: {}, dur: {}, orders: {},
    };
    out.sessions += w.sessions;
    out.notStarted += w.notStarted;
    out.passed += w.passed;
    out.failed += w.failed;
    out.stopped += w.stopped;
    w.reach.forEach((n, k) => (out!.reach[k] += n));
    w.stopAt.forEach((n, k) => (out!.stopAt[k] += n));
    out.fullPath += w.fullPath;
    out.retried += w.retried;
    out.app.android += w.app.android;
    out.app.ios += w.app.ios;
    out.app.both += w.app.both;
    for (const [svc, r] of Object.entries(w.ends)) addInto((out.ends[svc] ??= {}), r);
    for (const [svc, st] of Object.entries(w.svc)) {
      const o = (out.svc[svc] ??= { sessions: 0, retried: 0 });
      o.sessions += st.sessions;
      o.retried += st.retried;
      if (st.bySide) addInto((o.bySide ??= {}) as Record<string, number>, st.bySide as Record<string, number>);
    }
    for (const [svc, h] of Object.entries(w.dur)) addInto((out.dur[svc] ??= {}), h);
    // Older snapshots have no orders.
    for (const [k, [n, p]] of Object.entries(w.orders ?? {})) {
      const o = (out.orders[k] ??= [0, 0]);
      o[0] += n;
      o[1] += p;
    }
  }
  return out;
}

/** Sum of a bundle's app weeks in a span. Null when there is no app data in it. */
export function sumApp(weeks: readonly (AppWeek | null)[] | undefined, span: WeekSpan): AppWeek | null {
  if (!weeks) return null;
  let out: AppWeek | null = null;
  for (let i = span.from; i <= span.to; i++) {
    const w = weeks[i];
    if (!w) continue;
    out ??= { logs: {}, noCall: {}, back: {}, lexit: [], ocrStop: null };
    for (const [svc, byPlat] of Object.entries(w.logs)) {
      for (const [plat, st] of Object.entries(byPlat)) {
        if (!st) continue;
        const o = ((out.logs[svc] ??= {})[plat as "android" | "ios"] ??= { runs: 0, exits: {}, lastScreen: {}, screens: {} });
        o.runs += st.runs;
        addInto(o.exits as Record<string, number>, st.exits as Record<string, number>);
        addInto(o.lastScreen, st.lastScreen);
        addInto(o.screens, st.screens);
      }
    }
    addInto(out.noCall as Record<string, number>, w.noCall as Record<string, number>);
    for (const [g, st] of Object.entries(w.back)) {
      if (!st) continue;
      const o = (out.back[g as keyof AppWeek["back"]] ??= { sessions: 0, followed: 0, cameBack: 0, cameBackPassed: 0, busyDevice: 0 });
      o.sessions += st.sessions;
      o.followed += st.followed;
      o.cameBack += st.cameBack;
      o.cameBackPassed += st.cameBackPassed;
      o.busyDevice += st.busyDevice;
    }
    out.lexit.push(...w.lexit);
    if (w.ocrStop) {
      const o = (out.ocrStop ??= { sessions: 0, passed: 0, ocrNeverOk: 0, withDevice: 0, gaps: {}, next10mOcr: 0, next10mOther: 0 });
      o.sessions += w.ocrStop.sessions;
      o.passed += w.ocrStop.passed;
      o.ocrNeverOk += w.ocrStop.ocrNeverOk;
      o.withDevice += w.ocrStop.withDevice;
      addInto(o.gaps as Record<string, number>, w.ocrStop.gaps as Record<string, number>);
      o.next10mOcr += w.ocrStop.next10mOcr;
      o.next10mOther += w.ocrStop.next10mOther;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------------------------

export const STEP_SEPARATOR = " › ";

export function clientLabel(clientKey: string, names: JourneyNames | null): string {
  return names?.clients[clientKey] ?? `Client ${clientKey.slice(1)}`;
}

/** Bundle label, shown only when a client has more than one bundle. */
export function bundleLabel(b: BundleDef, names: JourneyNames | null): string {
  return names?.bundles[b.key] ?? `bundle ${b.index}`;
}

export function productLabel(row: RowDef): string {
  if (row.kind === "other") return "Other service orders";
  if (row.kind === "nocall") return "No service called";
  if (row.steps.length === 0) return "No expected order";
  return row.steps.map(serviceLabel).join(STEP_SEPARATOR);
}

/** End reason label (spec 3.7). Codes always come with their stored reason (handover copy rule). */
export function reasonLabel(key: string): string {
  const [cls, arg] = key.split(":");
  switch (cls) {
    case "1": {
      const r = ERROR_CODES[arg]?.reason;
      return r ? `Call failed (code ${arg}: ${r})` : `Call failed (code ${arg})`;
    }
    case "2":
      return "Call failed, no code";
    case "3":
      return "Liveness returned no result";
    case "4":
      return `Check did not pass (${CHECK_LABELS[arg as DecisionCheck] ?? arg})`;
    case "5":
      return "Document check did not finish";
    case "6":
      return `Next step never started (${serviceLabel(arg)})`;
    default:
      return "No reason in data";
  }
}

const isNoReason = (key: string) => key === "7" || key === "7a";

// ---------------------------------------------------------------------------------------------
// Level 0: table
// ---------------------------------------------------------------------------------------------

export type Status = "worse" | "stable" | "better" | "cant_compare";
export const STATUS_LABELS: Record<Status, string> = {
  worse: "Worse",
  stable: "Stable",
  better: "Better",
  cant_compare: "Can't compare",
};
/** Worst first (default sort). */
export const STATUS_ORDER: Status[] = ["worse", "stable", "better", "cant_compare"];

export interface TableRow {
  id: string;
  clientKey: string;
  bundleKey: string;
  clientLabel: string;
  /** Set when the client has more than one bundle. */
  bundleLabel: string | null;
  productLabel: string;
  kind: RowDef["kind"];
  steps: string[];
  prefix: boolean;
  hasApp: boolean;
  sessions: number;
  passed: number;
  passedShare: number;
  prevSessions: number;
  prevShare: number | null;
  /** Change in passed share, in percentage points. Null when the previous period has no session. */
  changePts: number | null;
  status: Status;
  /** Index in stopAt with most sessions that did not pass (0 = before the first step). */
  stopIndex: number | null;
  stopLabel: string;
  /** True when "Stops most at" is not a place (no expected order, other orders, one step). */
  stopMuted: boolean;
  /** Why the row cannot be compared, or null when it can. */
  compareNote: string | null;
  /** Worse rows: passed sessions lost against the previous share (sessions times the drop). */
  lostPasses: number;
}

export function statusOf(cur: { sessions: number; share: number }, prev: { sessions: number; share: number } | null): Status {
  const t = journeyThresholds;
  if (!prev || cur.sessions < t.minSessionsToCompare || prev.sessions < t.minSessionsToCompare) return "cant_compare";
  const pts = (cur.share - prev.share) * 100;
  if (pts <= -t.passedPts.red) return "worse";
  if (pts >= t.passedPts.green) return "better";
  return "stable";
}

/** Where most sessions that did not pass stopped. */
export function stopsMostAt(row: RowDef, w: RowWeek): { index: number | null; label: string } {
  if (row.kind === "other") return { index: null, label: "Different service orders" };
  if (row.kind === "nocall") return { index: 0, label: "Before the first step" };
  if (row.steps.length === 0) return { index: null, label: "No steps to compare" };
  let best = -1;
  let bestN = 0;
  w.stopAt.forEach((n, i) => {
    if (n > bestN) [best, bestN] = [i, n];
  });
  if (best < 0) return { index: null, label: "No stops" };
  if (best === 0) return { index: 0, label: "Before the first step" };
  if (best === row.steps.length)
    return {
      index: best,
      label: row.steps.length === 1 ? `At ${serviceLabel(row.steps[0])}, did not pass` : `At the last step (${serviceLabel(row.steps[best - 1])}), did not pass`,
    };
  return { index: best, label: `After ${serviceLabel(row.steps[best - 1])}` };
}

export function buildTable(
  env: EnvSnapshot,
  cur: WeekSpan,
  prev: WeekSpan | null,
  source: SourceFilter,
  names: JourneyNames | null,
): TableRow[] {
  const bundles = new Map(env.bundles.map((b) => [b.key, b]));
  const bundleCount = new Map(env.clients.map((c) => [c.key, c.bundleKeys.length]));
  const out: TableRow[] = [];
  for (const row of env.rows) {
    const b = bundles.get(row.bundleKey)!;
    if (source === "app" && !b.hasApp) continue;
    if (source === "server" && b.hasApp) continue;
    const w = sumRow(env.rowWeeks[row.id], cur, row.steps.length);
    if (!w || w.sessions === 0) continue;
    const p = prev ? sumRow(env.rowWeeks[row.id], prev, row.steps.length) : null;
    const share = w.passed / w.sessions;
    const prevShare = p && p.sessions > 0 ? p.passed / p.sessions : null;
    const stop = stopsMostAt(row, w);
    const prevForStatus = p && prevShare !== null ? { sessions: p.sessions, share: prevShare } : null;
    const status = statusOf({ sessions: w.sessions, share }, prevForStatus);
    out.push({
      id: row.id,
      clientKey: row.clientKey,
      bundleKey: row.bundleKey,
      clientLabel: clientLabel(row.clientKey, names),
      bundleLabel: (bundleCount.get(row.clientKey) ?? 1) > 1 ? bundleLabel(b, names) : null,
      productLabel: productLabel(row),
      kind: row.kind,
      steps: row.steps,
      prefix: row.prefix,
      hasApp: b.hasApp,
      sessions: w.sessions,
      passed: w.passed,
      passedShare: share,
      prevSessions: p?.sessions ?? 0,
      prevShare,
      changePts: prevShare === null ? null : (share - prevShare) * 100,
      status,
      stopIndex: stop.index,
      stopLabel: stop.label,
      stopMuted: stop.index === null,
      compareNote:
        status !== "cant_compare"
          ? null
          : prevShare === null
            ? "No earlier data"
            : w.sessions < journeyThresholds.minSessionsToCompare
              ? `Fewer than ${journeyThresholds.minSessionsToCompare} sessions`
              : `Fewer than ${journeyThresholds.minSessionsToCompare} sessions in the earlier period`,
      lostPasses: status === "worse" && prevShare !== null ? Math.round((prevShare - share) * w.sessions) : 0,
    });
  }
  return sortRows(out, "status", "desc");
}

export type SortKey = "status" | "client" | "sessions" | "passed" | "change";

/** Status sorts worst first, then the biggest drop, then most sessions. */
export function sortRows(rows: TableRow[], key: SortKey, dir: "asc" | "desc"): TableRow[] {
  const sign = dir === "asc" ? 1 : -1;
  // Worse rows: most passed sessions lost first, so the most affected client leads.
  const byStatus = (a: TableRow, b: TableRow) =>
    STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
    b.lostPasses - a.lostPasses ||
    (a.changePts ?? 0) - (b.changePts ?? 0) ||
    b.sessions - a.sessions;
  const comparable = (r: TableRow) => (r.status === "cant_compare" ? null : r.changePts);
  const cmp: Record<SortKey, (a: TableRow, b: TableRow) => number> = {
    status: (a, b) => (dir === "desc" ? byStatus(a, b) : -byStatus(a, b)),
    client: (a, b) => sign * -(`${a.clientLabel} ${a.productLabel}`.localeCompare(`${b.clientLabel} ${b.productLabel}`)),
    sessions: (a, b) => sign * (a.sessions - b.sessions),
    passed: (a, b) => sign * (a.passedShare - b.passedShare),
    // Rows that cannot be compared stay at the bottom in both directions.
    change: (a, b) => {
      const x = comparable(a);
      const y = comparable(b);
      if (x === null || y === null) return (x === null ? 1 : 0) - (y === null ? 1 : 0);
      return sign * (x - y);
    },
  };
  return [...rows].sort((a, b) => cmp[key](a, b) || a.id.localeCompare(b.id));
}

// ---------------------------------------------------------------------------------------------
// Summary sentence
// ---------------------------------------------------------------------------------------------

export function periodWords(weeks: number): { cur: string; prev: string } {
  return weeks === 1
    ? { cur: "In the last full week", prev: "the week before" }
    : { cur: `In the last ${weeks} weeks`, prev: `the ${weeks} weeks before` };
}

/**
 * One sentence from a template: how many clients passed fewer sessions than before, and where most
 * sessions that did not pass stopped.
 */
export function summarySentence(rows: readonly TableRow[], env: EnvSnapshot, cur: WeekSpan, weeksLen: number, isCustom: boolean): string {
  if (!rows.length) return "No sessions in this period.";
  const comparable = new Set(rows.filter((r) => r.status !== "cant_compare").map((r) => r.clientKey));
  const worse = new Set(rows.filter((r) => r.status === "worse").map((r) => r.clientKey));
  const words = isCustom ? { cur: "In this period", prev: "the same number of weeks before" } : periodWords(weeksLen);

  const stops = new Map<string, number>();
  let notPassed = 0;
  const rowDefs = new Map(env.rows.map((r) => [r.id, r]));
  for (const t of rows) {
    const def = rowDefs.get(t.id)!;
    const w = sumRow(env.rowWeeks[t.id], cur, def.steps.length)!;
    notPassed += w.sessions - w.passed;
    if (def.kind === "nocall") {
      stops.set("before the first step", (stops.get("before the first step") ?? 0) + w.notStarted);
      continue;
    }
    if (!def.steps.length) continue;
    w.stopAt.forEach((n, i) => {
      if (!n) return;
      const k = i === 0 ? "before the first step" : i === def.steps.length ? `at the last step (${serviceLabel(def.steps[i - 1])})` : `after ${serviceLabel(def.steps[i - 1])}`;
      stops.set(k, (stops.get(k) ?? 0) + n);
    });
  }
  const ranked = [...stops.entries()].sort((a, b) => b[1] - a[1]);
  const top = ranked[0];
  const lead = rows.filter((r) => r.status === "worse").sort((a, b) => b.lostPasses - a.lostPasses)[0];
  const ledBy = lead && lead.lostPasses > 0 ? `, led by ${lead.clientLabel} (about ${lead.lostPasses.toLocaleString("en-US")} fewer passed)` : "";
  const first = comparable.size
    ? `${words.cur}, ${worse.size} of ${comparable.size} clients that can be compared passed a smaller share of sessions than ${words.prev}${ledBy}.`
    : `${words.cur}, no client has enough sessions to compare with ${words.prev}.`;
  if (!top || !notPassed) return first;
  const FIRST = "before the first step";
  const where = (k: string, n: number) => `${k}${k === FIRST ? " (cause not confirmed)" : ""}, ${pct(n / notPassed)} of sessions that did not pass`;
  if (top[0] !== FIRST) return `${first} The most common place to stop was ${where(top[0], top[1])}.`;
  const atStep = ranked.find(([k]) => k !== FIRST);
  return atStep
    ? `${first} The most common place to stop was ${where(top[0], top[1])}. At a step, it was ${where(atStep[0], atStep[1])}.`
    : `${first} The most common place to stop was ${where(top[0], top[1])}.`;
}

// ---------------------------------------------------------------------------------------------
// Level 1: opened row
// ---------------------------------------------------------------------------------------------

export function pct(x: number, digits = 0): string {
  if (!Number.isFinite(x)) return "0%";
  const v = x * 100;
  if (v > 0 && v < 1 && digits === 0) return "<1%";
  // Never round a part up to the whole: 99.98% reads ">99%", not "100%".
  const max = 100 - 10 ** -digits;
  if (v > max && v < 100) return `>${max.toFixed(digits)}%`;
  return `${v.toFixed(digits)}%`;
}

export interface OutcomePart {
  key: "notStarted" | "passed" | "failed" | "stopped";
  label: string;
  n: number;
  share: number;
}

export interface StepBar {
  label: string;
  n: number;
  /** Share of all sessions of the row. */
  ofAll: number;
  /** Share of the bar before (the first bar is all sessions). */
  ofPrev: number;
}

export interface ReasonItem {
  key: string;
  label: string;
  n: number;
  share: number;
}

export interface OrderRow {
  /** Service labels in the order first called; empty = no service called. */
  steps: string[];
  sessions: number;
  passed: number;
  /** True when this is the row's expected order. */
  expected: boolean;
}

/** How many service orders the panel lists before summing the rest. */
export const ORDERS_SHOWN = 6;

/** Service orders a row's sessions took in the period, most sessions first. */
export function ordersFor(row: RowDef, w: RowWeek, limit = ORDERS_SHOWN): { top: OrderRow[]; more: { orders: number; sessions: number; passed: number } } {
  const expectedKey = row.steps.join(">");
  const all = Object.entries(w.orders ?? {})
    .map(([k, [n, p]]) => ({ steps: k ? k.split(">").map(serviceLabel) : [], sessions: n, passed: p, expected: row.steps.length > 0 && k === expectedKey }))
    .sort((a, b) => b.sessions - a.sessions || a.steps.length - b.steps.length);
  const rest = all.slice(limit);
  return {
    top: all.slice(0, limit),
    more: { orders: rest.length, sessions: rest.reduce((a, r) => a + r.sessions, 0), passed: rest.reduce((a, r) => a + r.passed, 0) },
  };
}

export interface RowDetail {
  /** Expected order as service labels (the product's flow); empty when there is none. */
  flow: string[];
  orders: ReturnType<typeof ordersFor>;
  sessions: number;
  outcomes: OutcomePart[];
  /** Started sessions: followed the expected order exactly / retried a step. */
  started: number;
  followedShare: number | null;
  retriedShare: number;
  bars: StepBar[];
  /** Index into bars of the step where most sessions stopped; null when not applicable. */
  highlight: number | null;
  reasons: {
    /** Service whose end reasons are shown, or null for "before the first step". */
    svc: string | null;
    title: string;
    top: ReasonItem[];
    noReason: ReasonItem | null;
    total: number;
    distinct: number;
  } | null;
}

export const OUTCOME_LABELS: Record<OutcomePart["key"], string> = {
  notStarted: "Not started",
  passed: "Passed",
  failed: "Failed",
  stopped: "Stopped before finishing",
};

export function rowDetail(row: RowDef, w: RowWeek): RowDetail {
  const started = w.sessions - w.notStarted;
  const outcomes: OutcomePart[] = (["notStarted", "passed", "failed", "stopped"] as const).map((key) => ({
    key,
    label: OUTCOME_LABELS[key],
    n: w[key],
    share: w.sessions ? w[key] / w.sessions : 0,
  }));

  const bars: StepBar[] = [];
  let highlight: number | null = null;
  if (row.kind === "product" && row.steps.length >= 1) {
    bars.push({ label: "Session created", n: w.sessions, ofAll: 1, ofPrev: 1 });
    row.steps.forEach((s, k) => {
      const prevN = k === 0 ? w.sessions : w.reach[k - 1];
      bars.push({ label: serviceLabel(s), n: w.reach[k], ofAll: w.sessions ? w.reach[k] / w.sessions : 0, ofPrev: prevN ? w.reach[k] / prevN : 0 });
    });
    const stop = stopsMostAt(row, w);
    highlight = row.steps.length > 1 ? stop.index : null;
  }

  return {
    flow: row.steps.map(serviceLabel),
    orders: ordersFor(row, w),
    sessions: w.sessions,
    outcomes,
    started,
    followedShare: row.steps.length >= 2 && started ? w.fullPath / started : null,
    retriedShare: started ? w.retried / started : 0,
    bars,
    highlight,
    reasons: reasonsFor(row, w, highlight),
  };
}

/** Top reasons where sessions ended: at the highlighted step, or at the service with most ends. */
export function reasonsFor(row: RowDef, w: RowWeek, highlight: number | null): RowDetail["reasons"] {
  if (highlight === 0 || row.kind === "nocall") {
    const outOfOrder = row.kind === "nocall" ? 0 : (w.stopAt[0] ?? 0) - w.notStarted;
    const items: ReasonItem[] = [];
    const total = w.notStarted + Math.max(0, outOfOrder);
    if (w.notStarted) items.push({ key: "nocall", label: "No service called (cause not confirmed)", n: w.notStarted, share: w.notStarted / total });
    if (outOfOrder > 0) items.push({ key: "order", label: "First service called was not the first step", n: outOfOrder, share: outOfOrder / total });
    return total ? { svc: null, title: "Why sessions ended before the first step", top: items, noReason: null, total, distinct: items.length } : null;
  }
  let svc: string | null = highlight !== null && highlight > 0 ? row.steps[highlight - 1] : null;
  if (!svc) {
    let best = 0;
    for (const [s, r] of Object.entries(w.ends)) {
      const n = Object.values(r).reduce((a, b) => a + b, 0);
      if (n > best) [svc, best] = [s, n];
    }
  }
  if (!svc || !w.ends[svc]) return null;
  const entries = Object.entries(w.ends[svc]);
  const total = entries.reduce((a, [, n]) => a + n, 0);
  const noReasonN = entries.filter(([k]) => isNoReason(k)).reduce((a, [, n]) => a + n, 0);
  const merged = new Map<string, number>();
  for (const [k, n] of entries) if (!isNoReason(k)) merged.set(k, n);
  const top = [...merged.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, 3)
    .map(([key, n]) => ({ key, label: reasonLabel(key), n, share: n / total }));
  return {
    svc,
    title: `Why sessions ended at ${serviceLabel(svc)}`,
    top,
    noReason: noReasonN ? { key: "7", label: "No reason in data", n: noReasonN, share: noReasonN / total } : null,
    total,
    distinct: merged.size + (noReasonN ? 1 : 0),
  };
}

/** All end reasons of a service, for the full report. */
export function allReasons(w: RowWeek, svc: string): ReasonItem[] {
  const entries = Object.entries(w.ends[svc] ?? {});
  const total = entries.reduce((a, [, n]) => a + n, 0);
  const merged = new Map<string, number>();
  for (const [k, n] of entries) {
    const key = isNoReason(k) ? "7" : k;
    merged.set(key, (merged.get(key) ?? 0) + n);
  }
  return [...merged.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .map(([key, n]) => ({ key, label: reasonLabel(key), n, share: total ? n / total : 0 }));
}

// ---------------------------------------------------------------------------------------------
// App data (bundle level)
// ---------------------------------------------------------------------------------------------

export interface AppSummary {
  /** Sessions with app data in the bundle, and their share of the bundle's sessions. */
  appSessions: number;
  bundleSessions: number;
  share: number;
  /** Runs that did not finish in the app, and their most common ending. */
  runs: number;
  notFinished: number;
  topExit: { cls: SdkExitClass; n: number; share: number } | null;
}

export function bundleSessions(env: EnvSnapshot, bundleKey: string, span: WeekSpan): { sessions: number; app: number } {
  let sessions = 0;
  let app = 0;
  for (const r of env.rows) {
    if (r.bundleKey !== bundleKey) continue;
    const w = sumRow(env.rowWeeks[r.id], span, r.steps.length);
    if (!w) continue;
    sessions += w.sessions;
    app += w.app.android + w.app.ios + w.app.both;
  }
  return { sessions, app };
}

export function appSummary(env: EnvSnapshot, bundleKey: string, span: WeekSpan): AppSummary {
  const { sessions, app } = bundleSessions(env, bundleKey, span);
  const a = sumApp(env.appWeeks[bundleKey], span);
  const exits = new Map<SdkExitClass, number>();
  let runs = 0;
  for (const byPlat of Object.values(a?.logs ?? {})) {
    for (const st of Object.values(byPlat)) {
      if (!st) continue;
      runs += st.runs;
      for (const [k, n] of Object.entries(st.exits)) exits.set(k as SdkExitClass, (exits.get(k as SdkExitClass) ?? 0) + (n ?? 0));
    }
  }
  const notFinished = runs - (exits.get("success") ?? 0);
  const top = [...exits.entries()].filter(([k]) => k !== "success").sort((x, y) => y[1] - x[1])[0];
  return {
    appSessions: app,
    bundleSessions: sessions,
    share: sessions ? app / sessions : 0,
    runs,
    notFinished,
    topExit: top && notFinished ? { cls: top[0], n: top[1], share: top[1] / notFinished } : null,
  };
}

/** Sessions with no call, by what the app shows (spec S6). */
export function noCallBreakdown(a: AppWeek | null): { cls: NoCallClass; n: number }[] {
  if (!a) return [];
  return (Object.entries(a.noCall) as [NoCallClass, number][]).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]).map(([cls, n]) => ({ cls, n }));
}

// ---------------------------------------------------------------------------------------------
// Snapshot age
// ---------------------------------------------------------------------------------------------

export function snapshotAgeDays(dataThrough: string, today: string): number {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${dataThrough}T00:00:00Z`)) / 86_400_000);
}

export function isStale(dataThrough: string, today: string): boolean {
  return snapshotAgeDays(dataThrough, today) > journeyThresholds.staleSnapshotDays;
}
