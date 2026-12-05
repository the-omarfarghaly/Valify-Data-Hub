/**
 * Journey snapshot format. The snapshot holds weekly, additive counts per row (client and product)
 * and per bundle (app data), so any whole-week period is a sum of weeks.
 *
 * No real client or bundle names and no device or session IDs are stored here: clients and bundles
 * have keys ("c01", "b01") and the names live only in the git-ignored names file (decision D-05).
 */
import type { NoCallClass, SdkExitClass } from "./classify";

export type Env = "production" | "stage";
export const ENVS: readonly Env[] = ["production", "stage"];

export interface JourneySnapshot {
  version: 1;
  /** When the BigQuery queries ran (ISO). */
  queriedAt: string;
  /** Last day of the last full week in the snapshot (YYYY-MM-DD, Cairo). */
  dataThrough: string;
  /** Monday of each full week, ascending. */
  weeks: string[];
  /** Weeks used to find expected orders and products (spec 5.1, 5.2). */
  definitionWeeks: string[];
  env: Record<Env, EnvSnapshot>;
}

export interface EnvSnapshot {
  /** Sessions with a call in the 10 minutes before the query ran, not complete (D-01). */
  stillOpen: number;
  /** Bundles left out of totals (D-02), with sessions per week. */
  excluded: { bundleKey: string; reason: "never_complete"; sessions: number[] }[];
  clients: ClientDef[];
  bundles: BundleDef[];
  rows: RowDef[];
  /** Per row id, one entry per week (aligned with `weeks`); null = no session that week. */
  rowWeeks: Record<string, (RowWeek | null)[]>;
  /** Per bundle key, one entry per week; null = no app data that week. */
  appWeeks: Record<string, (AppWeek | null)[]>;
}

export interface ClientDef {
  key: string;
  bundleKeys: string[];
}

export interface BundleDef {
  key: string;
  clientKey: string;
  /** 1-based position of this bundle within its client, by sessions. */
  index: number;
  /** The bundle has mobile SDK logs in the snapshot window ("App + server"). */
  hasApp: boolean;
  /** More than one product (spec 5.2, D1). Sessions with no call cannot be given a product then. */
  multiProduct: boolean;
}

/**
 * "product": one product of a bundle. "other": started sessions whose service order fits no product
 * (also the "no expected order" state). "nocall": sessions with no call in a multi-product bundle,
 * which cannot be given a product (decision D-09).
 */
export type RowKind = "product" | "other" | "nocall";

export interface RowDef {
  /** Stable id used in the URL, for example "c03-b05-p1". */
  id: string;
  bundleKey: string;
  clientKey: string;
  kind: RowKind;
  /** Expected service order for this row. Empty for "other". */
  steps: string[];
  /** Spec 5.2: the list is the start of a longer product ("May be an early stop. Not confirmed"). */
  prefix: boolean;
}

/** Reason key: "1:<code>", "2", "3", "4:<check>", "5", "6:<missing step>", "7", "7a". */
export type ReasonKey = string;

export interface RowWeek {
  /** All sessions of the row. For a multi-product bundle, sessions with no call are in its "nocall" row. */
  sessions: number;
  notStarted: number;
  passed: number;
  failed: number;
  stopped: number;
  /** reach[k] = sessions that reached step k+1 of the expected order, in order from the first. */
  reach: number[];
  /**
   * Sessions that did not pass, by the last expected step they reached: index 0 = before the first
   * step (including no call), index k = stopped after step k.
   */
  stopAt: number[];
  /** Sessions whose ordered services equal the expected order exactly. */
  fullPath: number;
  /** Started sessions that retried at least one step (spec 3.5). */
  retried: number;
  /** Sessions with mobile SDK logs, by platform. */
  app: { android: number; ios: number; both: number };
  /** Started sessions that did not pass: last-call service -> reason key -> sessions. */
  ends: Record<string, Record<ReasonKey, number>>;
  /** Per service called: sessions that called it, and sessions that retried it (OCR: by side). */
  svc: Record<string, { sessions: number; retried: number; bySide?: Partial<Record<OcrSide, number>> }>;
  /** Step time histogram per service: bucket lower edge in seconds -> sessions. */
  dur: Record<string, Record<string, number>>;
  /**
   * Service orders seen: services in the order first called, joined with ">" ("" = no service
   * called) -> [sessions, passed]. Shows which flows a row's sessions actually took.
   */
  orders: Record<string, [number, number]>;
}

export type OcrSide = "front" | "back" | "both" | "none";

export type Platform = "android" | "ios";

export interface AppWeek {
  /** SDK runs per SDK service and platform. */
  logs: Record<string, Partial<Record<Platform, AppLogStats>>>;
  /** Sessions with no call, by app evidence (spec S6, S7). */
  noCall: Partial<Record<NoCallClass, number>>;
  /** Same device, new session within 7 days (spec S8), by the outcome of this session. */
  back: Partial<Record<BackGroup, BackStats>>;
  /** Liveness error exits with no reason (spec S9): last event before exit. */
  lexit: { platform: string; key: string; screen: string; secs: number; n: number }[];
  /** Sessions whose first call is OCR and that called nothing else (spec 6.1, S10). */
  ocrStop: OcrStopStats | null;
}

export interface AppLogStats {
  runs: number;
  exits: Partial<Record<SdkExitClass, number>>;
  /** Last screen of runs that did not succeed. */
  lastScreen: Record<string, number>;
  /** Runs that reached each screen. */
  screens: Record<string, number>;
}

export type BackGroup = "passed" | "not_passed" | "not_started";

export interface BackStats {
  sessions: number;
  /** Sessions with a full 7 days of data after them (only these are counted below). */
  followed: number;
  cameBack: number;
  cameBackPassed: number;
  /** Sessions on a device with more than 20 sessions within 15 days either side (spec 3.6 context). */
  busyDevice: number;
}

export type GapBucket = "overlap" | "0_60s" | "1_10m" | "10_60m" | "1_24h" | "1_7d" | "none_7d";

export interface OcrStopStats {
  sessions: number;
  passed: number;
  ocrNeverOk: number;
  withDevice: number;
  gaps: Partial<Record<GapBucket, number>>;
  /** Next session within 10 minutes that starts with OCR again / with another service. */
  next10mOcr: number;
  next10mOther: number;
}

/** Git-ignored file with the real names (decision D-05). */
export interface JourneyNames {
  clients: Record<string, string>;
  bundles: Record<string, string>;
}
