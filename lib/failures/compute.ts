/**
 * Failures page logic. Pure, no I/O: takes the compact query result and returns the
 * summary, error logs and code detail. Classification comes only from config/error-categories.ts.
 *
 * Definitions (shown on the page next to each metric):
 * - Failure: a transaction with status = false. Legacy ValificationErrorCodes.* and junk rows
 *   (text with no numeric code) are not counted.
 * - Code rate: failures with this code divided by all transactions in the services where the code
 *   occurred (in the selected or previous period).
 * - Client rate: the same, for one client: that client's failures with the code divided by that
 *   client's transactions in the same services.
 * - Overall rate: the code rate across all clients. Ratio = client rate / overall rate.
 */
import {
  CATEGORIES,
  ML_DETAIL_NOTES,
  classifyFailure,
  type CategoryId,
  type Classification,
} from "@/config/error-categories";
import { failureThresholds, type FailureThresholds } from "@/config/thresholds";
import type {
  ChangeStatus,
  ClientErrorLog,
  ClientErrorRow,
  ClientPattern,
  CodeDetail,
  ErrorLog,
  ErrorLogRow,
  FailureBase,
  FailureFilters,
  FailureSummary,
  PeriodCount,
} from "@/lib/data/failures-types";
import { addDays, daysInRange } from "@/lib/dates";

type Period = 0 | 1; // 0 = current, 1 = previous

/** Counter keyed by string, one per period. */
class Counter {
  readonly m: [Map<string, number>, Map<string, number>] = [new Map(), new Map()];
  add(p: Period, k: string, n: number) {
    this.m[p].set(k, (this.m[p].get(k) ?? 0) + n);
  }
  get(p: Period, k: string) {
    return this.m[p].get(k) ?? 0;
  }
}

const SEP = "\u0001";
const k2 = (a: string, b: string) => a + SEP + b;
const k3 = (a: string, b: string, c: string) => a + SEP + b + SEP + c;

export interface Aggregate {
  base: FailureBase;
  info: Map<string, Classification>;
  tx: [number, number];
  txByService: Counter;
  txByServiceClient: Counter;
  failures: [number, number];
  byCategory: Counter;
  byKey: Counter;
  byKeyService: Counter;
  byKeyClient: Counter;
  /** current period only */
  byKeyClientDay: Map<string, Map<string, Map<string, number>>>;
  byKeyDay: Counter;
  mlDetail: Map<string, number>;
  /** services where each key occurred, either period */
  keyServices: Map<string, Set<string>>;
}

/** One pass over the rows. The service filter applies to everything, denominators included. */
/**
 * Classifier for the base's failure signatures: null for a successful row. Service matters for the
 * document_verification and iScore rules, so results are cached per (signature, service).
 * Shared with the Client Profile (lib/clients/profile.ts).
 */
export function signatureClassifier(base: FailureBase): (sig: number, service: string) => Classification | null {
  const perService = new Map<string, Classification>();
  return (sig, service) => {
    const s = base.signatures[sig];
    if (!s.failed) return null;
    const key = `${sig}|${service}`;
    let c = perService.get(key);
    if (!c) {
      c = classifyFailure({
        service,
        code: s.code,
        hasErrorText: Boolean(s.hasText),
        failureCode: s.failureCode,
        providerMarker: s.iscoreError ? "iscore" : null,
        mlCode: s.mlCode,
      });
      perService.set(key, c);
    }
    return c;
  };
}

export function aggregate(base: FailureBase, filters: FailureFilters = {}): Aggregate {
  const classify = signatureClassifier(base);

  const a: Aggregate = {
    base,
    info: new Map(),
    tx: [0, 0],
    txByService: new Counter(),
    txByServiceClient: new Counter(),
    failures: [0, 0],
    byCategory: new Counter(),
    byKey: new Counter(),
    byKeyService: new Counter(),
    byKeyClient: new Counter(),
    byKeyClientDay: new Map(),
    byKeyDay: new Counter(),
    mlDetail: new Map(),
    keyServices: new Map(),
  };

  const curStart = base.current.start;
  for (const [di, si, ci, sig, n] of base.rows) {
    const day = base.days[di];
    const service = base.services[si];
    if (filters.service && service !== filters.service) continue;
    const client = base.clients[ci];
    const p: Period = day >= curStart ? 0 : 1;

    a.tx[p] += n;
    a.txByService.add(p, service, n);
    a.txByServiceClient.add(p, k2(service, client), n);

    const c = classify(sig, service);
    if (!c || c.excluded) continue;
    if (!a.info.has(c.key)) a.info.set(c.key, c);

    a.failures[p] += n;
    a.byCategory.add(p, c.category, n);
    a.byKey.add(p, c.key, n);
    a.byKeyService.add(p, k2(c.key, service), n);
    a.byKeyClient.add(p, k2(c.key, client), n);
    a.byKeyDay.add(p, k2(c.key, day), n);
    let svcs = a.keyServices.get(c.key);
    if (!svcs) a.keyServices.set(c.key, (svcs = new Set()));
    svcs.add(service);

    if (p === 0) {
      let byClient = a.byKeyClientDay.get(c.key);
      if (!byClient) a.byKeyClientDay.set(c.key, (byClient = new Map()));
      let byDay = byClient.get(client);
      if (!byDay) byClient.set(client, (byDay = new Map()));
      byDay.set(day, (byDay.get(day) ?? 0) + n);

      const s = base.signatures[sig];
      if (s.mlCode) {
        const mk = k3(c.key, service, `${s.mlCode}${SEP}${s.mlValue ?? ""}`);
        a.mlDetail.set(mk, (a.mlDetail.get(mk) ?? 0) + n);
      }
    }
  }
  return a;
}

const rate = (count: number, tx: number): number | null => (tx > 0 ? count / tx : null);

export function rateChangePct(cur: PeriodCount, prev: PeriodCount): number | null {
  if (cur.rate === null || prev.rate === null || prev.rate === 0) return null;
  return Math.round(((cur.rate - prev.rate) / prev.rate) * 1000) / 10;
}

export function changeStatus(cur: PeriodCount, prev: PeriodCount, t: FailureThresholds = failureThresholds): ChangeStatus {
  if (cur.count < t.rateChange.minCount && prev.count < t.rateChange.minCount) return "too_few";
  if (prev.rate === null || cur.rate === null) return "no_previous";
  if (prev.rate === 0) return cur.rate > 0 ? "worse" : "no_change";
  // Rounded to 1 decimal so the status matches the change shown on the page.
  const shown = rateChangePct(cur, prev)!;
  if (shown >= t.rateChange.relativePct) return "worse";
  if (shown <= -t.rateChange.relativePct) return "better";
  return "no_change";
}

/** Transactions in the services where a key occurred, for one period, optionally for one client. */
function keyTx(a: Aggregate, key: string, p: Period, client?: string): number {
  let tx = 0;
  for (const s of a.keyServices.get(key) ?? []) {
    tx += client === undefined ? a.txByService.get(p, s) : a.txByServiceClient.get(p, k2(s, client));
  }
  return tx;
}

function keyCount(a: Aggregate, key: string, p: Period): PeriodCount {
  const count = a.byKey.get(p, key);
  return { count, rate: rate(count, keyTx(a, key, p)) };
}

export function computeSummary(a: Aggregate, t: FailureThresholds = failureThresholds): FailureSummary {
  const fCur: PeriodCount = { count: a.failures[0], rate: rate(a.failures[0], a.tx[0]) };
  const fPrev: PeriodCount = { count: a.failures[1], rate: rate(a.failures[1], a.tx[1]) };
  const withReason = (p: Period) =>
    a.failures[p] > 0 ? (a.failures[p] - a.byCategory.get(p, "no_code")) / a.failures[p] : null;
  return {
    environment: a.base.environment,
    current: a.base.current,
    previous: a.base.previous,
    transactions: { current: a.tx[0], previous: a.tx[1] },
    failures: { current: fCur, previous: fPrev, change: changeStatus(fCur, fPrev, t), rateChangePct: rateChangePct(fCur, fPrev) },
    withReasonShare: { current: withReason(0), previous: withReason(1) },
    categories: CATEGORIES.map((c) => {
      const cur: PeriodCount = { count: a.byCategory.get(0, c.id), rate: rate(a.byCategory.get(0, c.id), a.tx[0]) };
      const prev: PeriodCount = { count: a.byCategory.get(1, c.id), rate: rate(a.byCategory.get(1, c.id), a.tx[1]) };
      return {
        category: c.id,
        current: cur,
        previous: prev,
        share: a.failures[0] > 0 ? cur.count / a.failures[0] : 0,
        change: changeStatus(cur, prev, t),
        rateChangePct: rateChangePct(cur, prev),
      };
    }),
    queriedAt: a.base.queriedAt,
  };
}

/** Days in the current period on which at least minClients clients rose together for a key. */
function sameDayRiseDays(a: Aggregate, key: string, t: FailureThresholds): string[] {
  const { minClients, riseFactor, minDailyCount } = t.manyClientsSameDay;
  const prevDays = daysInRange(a.base.previous);
  const risingByDay = new Map<string, number>();
  for (const [client, byDay] of a.byKeyClientDay.get(key) ?? []) {
    const prevAvg = a.byKeyClient.get(1, k2(key, client)) / prevDays;
    for (const [day, n] of byDay) {
      if (n >= minDailyCount && n >= riseFactor * prevAvg) risingByDay.set(day, (risingByDay.get(day) ?? 0) + 1);
    }
  }
  return [...risingByDay].filter(([, c]) => c >= minClients).map(([d]) => d).sort();
}

/** Clients with at least one transaction in the key's services in the current period. */
function clientsUsingServices(a: Aggregate, key: string): number {
  const svcs = a.keyServices.get(key) ?? new Set<string>();
  const seen = new Set<string>();
  for (const k of a.txByServiceClient.m[0].keys()) {
    const [service, client] = k.split(SEP);
    if (svcs.has(service)) seen.add(client);
  }
  return seen.size;
}

function clientsForKey(a: Aggregate, key: string): { client: string; count: number }[] {
  const out: { client: string; count: number }[] = [];
  const prefix = key + SEP;
  for (const [k, n] of a.byKeyClient.m[0]) if (k.startsWith(prefix)) out.push({ client: k.slice(prefix.length), count: n });
  return out.sort((x, y) => y.count - x.count || x.client.localeCompare(y.client));
}

function servicesForKey(a: Aggregate, key: string, p: Period = 0): { service: string; count: number }[] {
  const out: { service: string; count: number }[] = [];
  const prefix = key + SEP;
  for (const [k, n] of a.byKeyService.m[p]) if (k.startsWith(prefix)) out.push({ service: k.slice(prefix.length), count: n });
  return out.sort((x, y) => y.count - x.count || x.service.localeCompare(y.service));
}

const keyMatches = (a: Aggregate, key: string, f: FailureFilters) => !f.category || a.info.get(key)?.category === f.category;

export function computeErrorLog(a: Aggregate, filters: FailureFilters = {}, t: FailureThresholds = failureThresholds): ErrorLog {
  const rows: ErrorLogRow[] = [];
  for (const [key, info] of a.info) {
    if (!keyMatches(a, key, filters)) continue;
    const cur = keyCount(a, key, 0);
    const prev = keyCount(a, key, 1);
    if (cur.count === 0 && prev.count === 0) continue;
    const clients = clientsForKey(a, key);
    const top = clients[0];
    const topShare = top && cur.count > 0 ? top.count / cur.count : 0;
    const riseDays = cur.count > 0 ? sameDayRiseDays(a, key, t) : [];
    const usingServices = clientsUsingServices(a, key);
    let pattern: ClientPattern = "several_clients";
    if (usingServices <= 1) pattern = "only_one_client_uses_service";
    else if (riseDays.length > 0) pattern = "many_clients_same_day";
    else if (top && topShare >= t.mostlyOneClient.minShare) pattern = "mostly_one_client";
    rows.push({
      key,
      code: info.code,
      reason: info.reason,
      category: info.category,
      note: info.note,
      services: servicesForKey(a, key).map((s) => s.service),
      current: cur,
      previous: prev,
      share: a.failures[0] > 0 ? cur.count / a.failures[0] : 0,
      change: changeStatus(cur, prev, t),
      rateChangePct: rateChangePct(cur, prev),
      clientsAffected: clients.length,
      clientsUsingServices: usingServices,
      topClient: top ? { name: top.client, count: top.count, share: topShare } : null,
      pattern,
      sameDayRiseDays: riseDays,
    });
  }
  rows.sort((x, y) => y.current.count - x.current.count || x.key.localeCompare(y.key));
  return { rows, totalFailures: a.failures[0] };
}

export function computeClientErrorLog(
  a: Aggregate,
  filters: FailureFilters = {},
  t: FailureThresholds = failureThresholds,
): ClientErrorLog {
  const rows: ClientErrorRow[] = [];
  const clientSet = new Set<string>();
  for (const [k, n] of a.byKeyClient.m[0]) {
    const [key, client] = k.split(SEP);
    if (!keyMatches(a, key, filters)) continue;
    const info = a.info.get(key)!;
    const clientRate = rate(n, keyTx(a, key, 0, client));
    const overallRate = keyCount(a, key, 0).rate;
    const ratio = clientRate !== null && overallRate ? clientRate / overallRate : null;
    clientSet.add(client);
    rows.push({
      client,
      key,
      code: info.code,
      reason: info.reason,
      category: info.category,
      count: n,
      previousCount: a.byKeyClient.get(1, k),
      clientRate,
      overallRate,
      ratio,
      higherThanOthers:
        ratio !== null && Math.round(ratio * 10) / 10 >= t.higherThanOthers.minRatio && n >= t.higherThanOthers.minCount,
    });
  }
  rows.sort((x, y) => (y.ratio ?? 0) - (x.ratio ?? 0) || y.count - x.count);
  return { rows, clients: [...clientSet].sort((x, y) => x.localeCompare(y)) };
}

export function computeCodeDetail(a: Aggregate, key: string): CodeDetail | null {
  const info = a.info.get(key);
  if (!info) return null;
  const cur = a.byKey.get(0, key);
  const offset = daysInRange(a.base.current);
  const daily: CodeDetail["daily"] = [];
  for (let d = a.base.current.start; d <= a.base.current.end; d = addDays(d, 1)) {
    const pd = addDays(d, -offset);
    daily.push({ day: d, count: a.byKeyDay.get(0, k2(key, d)), previousDay: pd, previousCount: a.byKeyDay.get(1, k2(key, pd)) });
  }
  const mlDetail: CodeDetail["mlDetail"] = [];
  const prefix = key + SEP;
  for (const [k, n] of a.mlDetail) {
    if (!k.startsWith(prefix)) continue;
    const [, service, mlCode, mlValue] = k.split(SEP);
    const note = ML_DETAIL_NOTES[mlCode];
    if (note && note.services.includes(service)) mlDetail.push({ service, mlCode, mlValue: mlValue || null, count: n });
  }
  mlDetail.sort((x, y) => x.mlCode.localeCompare(y.mlCode) || y.count - x.count);
  return {
    key,
    code: info.code,
    reason: info.reason,
    category: info.category,
    note: info.note,
    daily,
    clients: clientsForKey(a, key).map((c) => ({
      client: c.client,
      count: c.count,
      share: cur > 0 ? c.count / cur : 0,
      clientRate: rate(c.count, keyTx(a, key, 0, c.client)),
    })),
    services: servicesForKey(a, key).map((s) => ({ service: s.service, count: s.count, share: cur > 0 ? s.count / cur : 0 })),
    mlDetail,
  };
}

export type { CategoryId };
