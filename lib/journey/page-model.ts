/**
 * Everything the Journey page renders, from the snapshot, the URL filters and (optionally) names.
 * Pure: no I/O. The page components only format what is here.
 */
import { SDK_EXIT_LABELS } from "@/config/journey";
import { clientKey } from "@/lib/clients/client-accounts";
import type { SdkExitClass } from "./classify";
import { journeyQuery, spanDates, type JourneyFilters } from "./period";
import type { JourneyNames, JourneySnapshot, RowDef } from "./types";
import {
  appSummary,
  buildTable,
  isStale,
  pct,
  rowDetail,
  sumRow,
  summarySentence,
  type AppSummary,
  type RowDetail,
  type TableRow,
} from "./view";

export interface PanelData extends RowDetail {
  id: string;
  kind: RowDef["kind"];
  prefix: boolean;
  hasApp: boolean;
  /** App data at bundle level (D-11): null for Server only bundles. */
  app: (AppSummary & { topExitLabel: string | null }) | null;
  reportHref: string;
}

export interface PageModel {
  dataThrough: string;
  stale: boolean;
  ageDays: number;
  cur: { start: string; end: string };
  prev: { start: string; end: string } | null;
  weeks: number;
  sentence: string;
  rows: TableRow[];
  panels: Record<string, PanelData>;
  footnotes: string[];
  /** True when the environment has no session at all in the period. */
  empty: boolean;
}

export function reportHref(rowId: string, f: Pick<JourneyFilters, "env" | "period" | "source">, custom?: { from: string; to: string }): string {
  const [client, ...rest] = rowId.split("-");
  return `/journey/${client}/${rest.join("-")}${journeyQuery({ env: f.env, period: f.period, source: f.source, ...custom })}`;
}

export function buildPageModel(snap: JourneySnapshot, f: JourneyFilters, names: JourneyNames | null, today: string): PageModel {
  const env = snap.env[f.env];
  const cur = spanDates(snap.weeks, f.cur);
  const prev = f.prev ? spanDates(snap.weeks, f.prev) : null;
  const weeks = f.cur.to - f.cur.from + 1;
  const allRows = buildTable(env, f.cur, f.prev, f.source, names);
  const onlyKey = f.client ? clientKey(f.client).key : null;
  const rows = onlyKey ? allRows.filter((r) => clientKey(r.clientLabel).key === onlyKey) : allRows;
  const custom = f.period === "custom" ? { from: cur.start, to: cur.end } : undefined;

  const panels: Record<string, PanelData> = {};
  const defs = new Map(env.rows.map((r) => [r.id, r]));
  const bundles = new Map(env.bundles.map((b) => [b.key, b]));
  const appCache = new Map<string, PanelData["app"]>();
  for (const t of rows) {
    const def = defs.get(t.id)!;
    const w = sumRow(env.rowWeeks[t.id], f.cur, def.steps.length)!;
    const b = bundles.get(def.bundleKey)!;
    if (b.hasApp && !appCache.has(b.key)) {
      const a = appSummary(env, b.key, f.cur);
      appCache.set(b.key, { ...a, topExitLabel: a.topExit ? SDK_EXIT_LABELS[a.topExit.cls as SdkExitClass] : null });
    }
    panels[t.id] = {
      ...rowDetail(def, w),
      id: t.id,
      kind: def.kind,
      prefix: def.prefix,
      hasApp: b.hasApp,
      app: b.hasApp ? appCache.get(b.key)! : null,
      reportHref: reportHref(t.id, f, custom),
    };
  }

  const footnotes: string[] = [];
  for (const x of env.excluded) {
    let n = 0;
    for (let i = f.cur.from; i <= f.cur.to; i++) n += x.sessions[i] ?? 0;
    footnotes.push(`1 bundle excluded: it is never marked complete (${n.toLocaleString("en-US")} sessions).`);
  }
  if (env.excluded.length > 1) footnotes.splice(0, footnotes.length, `${env.excluded.length} bundles excluded: they are never marked complete.`);
  footnotes.push(
    `Sessions still in progress when the data was read are not counted: ${env.stillOpen.toLocaleString("en-US")}.`,
    "Not started means the session was created but no service was called. The cause is not confirmed.",
  );

  const ageDays = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${snap.dataThrough}T00:00:00Z`)) / 86_400_000);
  return {
    dataThrough: snap.dataThrough,
    stale: isStale(snap.dataThrough, today),
    ageDays,
    cur,
    prev,
    weeks,
    sentence: summarySentence(allRows, env, f.cur, weeks, f.period === "custom"),
    rows,
    panels,
    footnotes,
    empty: allRows.length === 0,
  };
}

/** "Based on 16,721 sessions with app data (35% of this client's sessions)." */
export function appBaseLine(a: AppSummary): string {
  return `Based on ${a.appSessions.toLocaleString("en-US")} sessions with app data (${pct(a.share)} of this client's sessions).`;
}
