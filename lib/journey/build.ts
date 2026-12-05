/**
 * Builds the Journey snapshot from the raw rows of the three snapshot queries (sql/journey/).
 * Pure: no I/O. Real names go only to the returned `names` object, never into the snapshot.
 */
import { journeyRules } from "@/config/journey";
import {
  endReason,
  findProducts,
  matchProduct,
  singleProduct,
  noCallClass,
  outcomeOf,
  retriedServices,
  sdkExitClass,
  stepsReached,
  type LastCall,
  type ProductDef,
  type SeqGroup,
  type SessionState,
} from "./classify";
import type {
  AppWeek,
  BackGroup,
  BundleDef,
  ClientDef,
  Env,
  EnvSnapshot,
  GapBucket,
  JourneyNames,
  JourneySnapshot,
  OcrSide,
  Platform,
  RowDef,
  RowWeek,
} from "./types";
import { ENVS } from "./types";

// ---------------------------------------------------------------------------------------------
// Raw rows (one line of TSV each, last field = count)
// ---------------------------------------------------------------------------------------------

export interface SigRow {
  env: Env;
  bundle: string;
  week: string;
  inSpec: boolean;
  state: SessionState;
  started: boolean;
  platform: "" | "android" | "ios" | "both";
  seq: string;
  multi: string;
  anyBack: boolean;
  ocrOk: boolean;
  last: LastCall | null;
  n: number;
}

export interface DurRow { env: Env; bundle: string; week: string; seq: string; svc: string; bucket: string; n: number }
export interface ClientRow { env: Env; bundle: string; org: string; n: number }
export interface AppRows {
  logs: string[][];
  screens: string[][];
  nocall: string[][];
  back: string[][];
  lexit: string[][];
  ocrstop: string[][];
}
export interface RawData {
  sig: SigRow[];
  dur: DurRow[];
  clients: ClientRow[];
  stillOpen: Partial<Record<Env, number>>;
  app: AppRows;
}

const bool = (s: string) => s === "true";

export function parseTsv(text: string): string[][] {
  return text.split("\n").filter((l) => l.length > 0).map((l) => l.split("\t"));
}

export function parseSig(f: string[]): SigRow {
  if (f.length !== 26) throw new Error(`Signature line has ${f.length} fields, expected 26`);
  const [env, bundle, week, inSpec, state, started, platform, seq, multi, anyBack, ocrOk, lsvc, lok, lcode, lempty, ls, sim, dv, im, hr, fdv, bdv, ex, otpv, lside, n] = f;
  return {
    env: env as Env,
    bundle,
    week,
    inSpec: bool(inSpec),
    state: state as SessionState,
    started: bool(started),
    platform: platform as SigRow["platform"],
    seq,
    multi,
    anyBack: bool(anyBack),
    ocrOk: bool(ocrOk),
    last: lsvc
      ? { svc: lsvc, ok: bool(lok), code: lcode, emptyLiveness: bool(lempty), ls, sim, dv, im, hr, fdv, bdv, ex, otpv, side: lside as LastCall["side"] }
      : null,
    n: Number(n),
  };
}

export function parseDur(f: string[]): DurRow {
  const [env, bundle, week, seq, svc, bucket, n] = f;
  return { env: env as Env, bundle, week, seq, svc, bucket, n: Number(n) };
}

export function parseClient(f: string[]): ClientRow {
  const [env, bundle, org, n] = f;
  return { env: env as Env, bundle, org, n: Number(n) };
}

// ---------------------------------------------------------------------------------------------
// Weeks
// ---------------------------------------------------------------------------------------------

const DAY = 86_400_000;
const addDays = (iso: string, d: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + d * DAY).toISOString().slice(0, 10);

/** Mondays of full weeks between `firstMonday` and `lastDay` (inclusive), ascending. */
export function fullWeeks(firstMonday: string, lastDay: string): string[] {
  const out: string[] = [];
  for (let w = firstMonday; addDays(w, 6) <= lastDay; w = addDays(w, 7)) out.push(w);
  return out;
}

// ---------------------------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------------------------

export interface BuildOptions {
  firstMonday: string;
  /** Last complete day of data (Cairo). Weeks must end on or before it. */
  dataThrough: string;
  queriedAt: string;
  /**
   * Bundles that decision D1 (spec 2, 5.2) splits into products, by real bundle name. Every other
   * bundle has one expected order (spec 5.1). Read from a git-ignored file by the snapshot script.
   */
  productBundles: ReadonlySet<string>;
}

export interface BuildResult {
  snapshot: JourneySnapshot;
  names: JourneyNames;
  /** Per env, bundle name -> bundle key, for reconciliation (kept out of the snapshot). */
  bundleKeys: Record<string, string>;
  products: Record<Env, Record<string, ProductDef[]>>;
}

const pad = (n: number) => String(n).padStart(2, "0");

function emptyRowWeek(steps: number): RowWeek {
  return {
    sessions: 0,
    notStarted: 0,
    passed: 0,
    failed: 0,
    stopped: 0,
    reach: new Array(steps).fill(0),
    stopAt: new Array(steps + 1).fill(0),
    fullPath: 0,
    retried: 0,
    app: { android: 0, ios: 0, both: 0 },
    ends: {},
    svc: {},
    dur: {},
    orders: {},
  };
}

function bump<K extends string>(o: Partial<Record<K, number>>, k: K, n: number) {
  o[k] = (o[k] ?? 0) + n;
}

/** Which OCR sides were retried, from the `multi` field ("svc:front:back:both:none"). */
function ocrSidesRetried(multi: string, svc: string): OcrSide[] {
  const part = multi.split(",").find((p) => p.startsWith(`${svc}:`));
  if (!part) return [];
  const [, f, b, fb, nn] = part.split(":").map(Number);
  const sides: OcrSide[] = [];
  if (f >= 2) sides.push("front");
  if (b >= 2) sides.push("back");
  if (fb >= 2) sides.push("both");
  if (nn >= 2) sides.push("none");
  return sides;
}

export function reasonKey(r: ReturnType<typeof endReason>): string {
  switch (r.cls) {
    case 1:
      return `1:${r.code}`;
    case 4:
      return `4:${r.check}`;
    case 6:
      return `6:${r.missing}`;
    case 7:
      return r.sub ?? "7";
    default:
      return String(r.cls);
  }
}

export function buildSnapshot(raw: RawData, opts: BuildOptions): BuildResult {
  const weeks = fullWeeks(opts.firstMonday, opts.dataThrough);
  const weekIndex = new Map(weeks.map((w, i) => [w, i]));
  const definitionWeeks = weeks.slice(-journeyRules.definitionWeeks);
  const defSet = new Set(definitionWeeks);

  // Client (organization) of each bundle: the one with most sessions.
  const orgOf = new Map<string, string>();
  {
    const best = new Map<string, number>();
    for (const c of raw.clients) {
      const k = `${c.env}|${c.bundle}`;
      if ((best.get(k) ?? -1) < c.n) {
        best.set(k, c.n);
        orgOf.set(k, c.org || "(no client name)");
      }
    }
  }

  // Masked keys, shared by both environments: clients and bundles ranked by production sessions in
  // the definition weeks, then stage, then name (so the order is stable).
  const volume = new Map<string, [number, number]>(); // bundle -> [prod, stage]
  for (const r of raw.sig) {
    if (!defSet.has(r.week) && !weekIndex.has(r.week)) continue;
    const v = volume.get(r.bundle) ?? [0, 0];
    v[r.env === "production" ? 0 : 1] += defSet.has(r.week) ? r.n : 0;
    volume.set(r.bundle, v);
  }
  const bundleOrg = (bundle: string) => orgOf.get(`production|${bundle}`) ?? orgOf.get(`stage|${bundle}`) ?? "(no client name)";
  const orgVolume = new Map<string, [number, number]>();
  for (const [b, v] of volume) {
    const o = bundleOrg(b);
    const t = orgVolume.get(o) ?? [0, 0];
    orgVolume.set(o, [t[0] + v[0], t[1] + v[1]]);
  }
  const rank = <T>(m: Map<string, [number, number]>) =>
    [...m.entries()].sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1] || (a[0] < b[0] ? -1 : 1)).map(([k]) => k) as T[];
  const clientKeyOf = new Map<string, string>();
  rank<string>(orgVolume).forEach((o, i) => clientKeyOf.set(o, `c${pad(i + 1)}`));
  const bundleKeyOf = new Map<string, string>();
  rank<string>(volume).forEach((b, i) => bundleKeyOf.set(b, `b${pad(i + 1)}`));

  const names: JourneyNames = { clients: {}, bundles: {} };
  for (const [o, k] of clientKeyOf) names.clients[k] = o;
  for (const [b, k] of bundleKeyOf) names.bundles[k] = b;

  const env = {} as Record<Env, EnvSnapshot>;
  const productsOut = {} as Record<Env, Record<string, ProductDef[]>>;

  for (const e of ENVS) {
    const sig = raw.sig.filter((r) => r.env === e && weekIndex.has(r.week));
    const byBundle = new Map<string, SigRow[]>();
    for (const r of sig) byBundle.set(r.bundle, [...(byBundle.get(r.bundle) ?? []), r]);

    const bundles: BundleDef[] = [];
    const rows: RowDef[] = [];
    const rowWeeks: Record<string, (RowWeek | null)[]> = {};
    const excluded: EnvSnapshot["excluded"] = [];
    const products: Record<string, ProductDef[]> = {};
    // Per bundle, the row ids by product index; -1 = "other", -2 = "no call" (multi-product only).
    const rowFor = new Map<string, Map<number, string>>();
    const stepsOf = new Map<string, string[]>();

    const bundleNames = [...byBundle.keys()].sort((a, b) => (bundleKeyOf.get(a)! < bundleKeyOf.get(b)! ? -1 : 1));
    for (const bundle of bundleNames) {
      const rs = byBundle.get(bundle)!;
      const bKey = bundleKeyOf.get(bundle)!;
      const started = rs.filter((r) => r.started).reduce((a, r) => a + r.n, 0);
      const complete = rs.filter((r) => r.started && (r.state === "complete_success" || r.state === "complete_failed")).reduce((a, r) => a + r.n, 0);
      if (started >= journeyRules.neverCompleteMinStarted && complete === 0) {
        const sessions = new Array(weeks.length).fill(0);
        for (const r of rs) sessions[weekIndex.get(r.week)!] += r.n;
        excluded.push({ bundleKey: bKey, reason: "never_complete", sessions });
        continue;
      }
      const defRows = rs.filter((r) => defSet.has(r.week));
      const groups: SeqGroup[] = (defRows.some((r) => r.started) ? defRows : rs)
        .filter((r) => r.started)
        .map((r) => ({ seq: r.seq, state: r.state, n: r.n }));
      const prods = opts.productBundles.has(bundle)
        ? findProducts(groups, journeyRules.productMinShare)
        : [singleProduct(groups)];
      products[bKey] = prods;
      const org = bundleOrg(bundle);
      const cKey = clientKeyOf.get(org)!;
      const multi = prods.length > 1;
      bundles.push({ key: bKey, clientKey: cKey, index: 0, hasApp: rs.some((r) => r.platform !== ""), multiProduct: multi });

      const ids = new Map<number, string>();
      prods.forEach((p, i) => {
        const id = `${cKey}-${bKey}-p${i + 1}`;
        ids.set(i, id);
        rows.push({ id, bundleKey: bKey, clientKey: cKey, kind: "product", steps: p.steps, prefix: p.prefix });
        stepsOf.set(id, p.steps);
      });
      rowFor.set(bundle, ids);
    }

    // Number bundles within each client, by sessions (the key order is already by sessions).
    const clients = new Map<string, ClientDef>();
    for (const b of bundles) {
      const c = clients.get(b.clientKey) ?? { key: b.clientKey, bundleKeys: [] };
      c.bundleKeys.push(b.key);
      b.index = c.bundleKeys.length;
      clients.set(b.clientKey, c);
    }

    const ensureRow = (bundle: string, slot: number): string => {
      const ids = rowFor.get(bundle)!;
      const existing = ids.get(slot);
      if (existing) return existing;
      const b = bundles.find((x) => x.key === bundleKeyOf.get(bundle))!;
      const id = `${b.clientKey}-${b.key}-${slot === -2 ? "nocall" : "other"}`;
      rows.push({ id, bundleKey: b.key, clientKey: b.clientKey, kind: slot === -2 ? "nocall" : "other", steps: [], prefix: false } as RowDef);
      stepsOf.set(id, []);
      ids.set(slot, id);
      return id;
    };

    const week = (id: string, wi: number): RowWeek => {
      const arr = (rowWeeks[id] ??= new Array(weeks.length).fill(null));
      return (arr[wi] ??= emptyRowWeek(stepsOf.get(id)!.length));
    };

    for (const r of sig) {
      const ids = rowFor.get(r.bundle);
      if (!ids) continue; // excluded bundle
      const prods = products[bundleKeyOf.get(r.bundle)!];
      const seq = r.seq ? r.seq.split(">") : [];
      let slot: number;
      if (!r.started) slot = prods.length === 1 ? 0 : -2;
      else slot = matchProduct(seq, prods);
      const id = ensureRow(r.bundle, slot);
      const steps = stepsOf.get(id)!;
      const w = week(id, weekIndex.get(r.week)!);
      const outcome = outcomeOf({ state: r.state, started: r.started });

      w.sessions += r.n;
      if (outcome === "not_started") w.notStarted += r.n;
      else if (outcome === "passed") w.passed += r.n;
      else if (outcome === "failed") w.failed += r.n;
      else w.stopped += r.n;

      const reached = steps.length ? stepsReached(seq, steps) : 0;
      for (let k = 0; k < reached; k++) w.reach[k] += r.n;
      if (steps.length && seq.length === steps.length && reached === steps.length) w.fullPath += r.n;
      if (outcome !== "passed") w.stopAt[Math.min(reached, steps.length)] += r.n;
      const ord = (w.orders[seq.join(">")] ??= [0, 0]);
      ord[0] += r.n;
      if (outcome === "passed") ord[1] += r.n;

      if (r.platform) w.app[r.platform] += r.n;

      if (r.started) {
        const retried = retriedServices(r.multi);
        if (retried.size) w.retried += r.n;
        for (const s of new Set(seq)) {
          const st = (w.svc[s] ??= { sessions: 0, retried: 0 });
          st.sessions += r.n;
          if (retried.has(s)) {
            st.retried += r.n;
            if (s === "ocr" || s === "ocr_conf") for (const side of ocrSidesRetried(r.multi, s)) bump((st.bySide ??= {}), side, r.n);
          }
        }
        if ((outcome === "failed" || outcome === "stopped") && r.last) {
          const reason = endReason(r.last, { seq, expected: steps.length >= 2 ? steps : null, anyBack: r.anyBack });
          const k = reasonKey(reason);
          const byReason = (w.ends[r.last.svc] ??= {});
          byReason[k] = (byReason[k] ?? 0) + r.n;
        }
      }
    }

    for (const d of raw.dur) {
      if (d.env !== e || !weekIndex.has(d.week)) continue;
      const ids = rowFor.get(d.bundle);
      if (!ids) continue;
      const slot = matchProduct(d.seq.split(">"), products[bundleKeyOf.get(d.bundle)!]);
      const id = ids.get(slot) ?? ensureRow(d.bundle, slot);
      const w = week(id, weekIndex.get(d.week)!);
      const h = (w.dur[d.svc] ??= {});
      h[d.bucket] = (h[d.bucket] ?? 0) + d.n;
    }

    // App data per bundle and week.
    const appWeeks: Record<string, (AppWeek | null)[]> = {};
    const hasAppByKey = new Map(bundles.map((b) => [b.key, b.hasApp]));
    const app = (bundle: string, wk: string): AppWeek | null => {
      const key = bundleKeyOf.get(bundle);
      const wi = weekIndex.get(wk);
      if (!key || wi === undefined || !rowFor.has(bundle)) return null;
      const arr = (appWeeks[key] ??= new Array(weeks.length).fill(null));
      return (arr[wi] ??= { logs: {}, noCall: {}, back: {}, lexit: [], ocrStop: null });
    };
    const ofEnv = (rows: string[][]) => rows.filter((f) => f[0] === e);

    for (const f of ofEnv(raw.app.logs)) {
      const [, bundle, wk, service, platform, ok, userExit, errExit, qualitySig, sysErr, blockErr, qualityErr, hasActions, lastScreen, n] = f;
      const a = app(bundle, wk);
      if (!a || (platform !== "android" && platform !== "ios")) continue;
      const st = ((a.logs[service] ??= {})[platform as Platform] ??= { runs: 0, exits: {}, lastScreen: {}, screens: {} });
      const cnt = Number(n);
      st.runs += cnt;
      const cls = sdkExitClass({
        ok: bool(ok), userExit: bool(userExit), errExit: bool(errExit), qualitySig: bool(qualitySig),
        sysErr: bool(sysErr), blockErr: bool(blockErr), qualityErr: bool(qualityErr), hasActions: bool(hasActions),
      });
      bump(st.exits, cls, cnt);
      if (cls !== "success" && lastScreen) st.lastScreen[lastScreen] = (st.lastScreen[lastScreen] ?? 0) + cnt;
    }
    for (const f of ofEnv(raw.app.screens)) {
      const [, bundle, wk, service, platform, screen, n] = f;
      const a = app(bundle, wk);
      if (!a || (platform !== "android" && platform !== "ios")) continue;
      const st = ((a.logs[service] ??= {})[platform as Platform] ??= { runs: 0, exits: {}, lastScreen: {}, screens: {} });
      st.screens[screen] = (st.screens[screen] ?? 0) + Number(n);
    }
    for (const f of ofEnv(raw.app.nocall)) {
      const [, bundle, wk, hasLog, gate, sys, userExit, hasActions, n] = f;
      const key = bundleKeyOf.get(bundle);
      const a = app(bundle, wk);
      if (!a || !key) continue;
      const cls = noCallClass({ hasLog: bool(hasLog), gate: bool(gate), sys: bool(sys), userExit: bool(userExit), hasActions: bool(hasActions) }, hasAppByKey.get(key) ?? false);
      bump(a.noCall, cls, Number(n));
    }
    for (const f of ofEnv(raw.app.back)) {
      const [, bundle, wk, started, state, followed, next7, nextOk, busy, n] = f;
      const a = app(bundle, wk);
      if (!a) continue;
      const g: BackGroup = !bool(started) ? "not_started" : state === "complete_success" ? "passed" : "not_passed";
      const st = (a.back[g] ??= { sessions: 0, followed: 0, cameBack: 0, cameBackPassed: 0, busyDevice: 0 });
      const cnt = Number(n);
      st.sessions += cnt;
      if (bool(busy)) st.busyDevice += cnt;
      if (bool(followed)) {
        st.followed += cnt;
        if (bool(next7)) st.cameBack += cnt;
        if (bool(nextOk)) st.cameBackPassed += cnt;
      }
    }
    for (const f of ofEnv(raw.app.lexit)) {
      const [, bundle, wk, platform, key, screen, secs, n] = f;
      const a = app(bundle, wk);
      if (!a) continue;
      a.lexit.push({ platform, key, screen, secs: Number(secs), n: Number(n) });
    }
    for (const f of ofEnv(raw.app.ocrstop)) {
      const [, bundle, wk, , ok, ocrOk, hasDevice, gap, nextOcr, n] = f;
      const a = app(bundle, wk);
      if (!a) continue;
      const st = (a.ocrStop ??= { sessions: 0, passed: 0, ocrNeverOk: 0, withDevice: 0, gaps: {}, next10mOcr: 0, next10mOther: 0 });
      const cnt = Number(n);
      st.sessions += cnt;
      if (bool(ok)) st.passed += cnt;
      if (!bool(ocrOk)) st.ocrNeverOk += cnt;
      if (bool(hasDevice)) {
        st.withDevice += cnt;
        bump(st.gaps, gap as GapBucket, cnt);
        if (gap === "0_60s" || gap === "1_10m") {
          if (bool(nextOcr)) st.next10mOcr += cnt;
          else st.next10mOther += cnt;
        }
      }
    }

    env[e] = {
      stillOpen: raw.stillOpen[e] ?? 0,
      excluded,
      clients: [...clients.values()].sort((a, b) => (a.key < b.key ? -1 : 1)),
      bundles,
      rows,
      rowWeeks,
      appWeeks,
    };
    productsOut[e] = products;
  }

  return {
    snapshot: { version: 1, queriedAt: opts.queriedAt, dataThrough: opts.dataThrough, weeks, definitionWeeks, env },
    names,
    bundleKeys: Object.fromEntries(bundleKeyOf),
    products: productsOut,
  };
}
