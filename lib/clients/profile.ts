/**
 * Client Profile model: one client's services from the Failures base (the same cached query as the
 * Failures page: counts per day, service, client and failure signature, successes included).
 * Statuses and signals reuse Level 1's rules (signals.ts) per service. Pure.
 */
import type { CategoryId } from "@/config/error-categories";
import { serviceLabel } from "@/config/services";
import type { DateRange } from "@/lib/data/service-performance-types";
import { periodStats } from "@/lib/data/service-performance-types";
import type { FailureBase } from "@/lib/data/failures-types";
import { addDays, formatRange } from "@/lib/dates";
import { signatureClassifier } from "@/lib/failures/signature-classifier";
import { clientsConfig as cfg } from "./clients.config";
import { clientKey } from "./client-accounts";
import { formatPercent } from "./format";
import { changePct } from "./portfolio";
import { evaluate, pointsChange, SEVERITY_RANK, statusReason, type ClientStatus, type Signal } from "./signals";

/** "Our side" and "User side" only where the Failures categories say so; other categories get no label. */
const SIDE: Partial<Record<CategoryId, "our" | "user">> = { valify_platform: "our", user_input: "user" };

export interface ServiceProfile {
  name: string;
  volume: number;
  previousVolume: number;
  /** null when the service had no calls before. */
  volumeChangePct: number | null;
  /** 0 to 100, null with no calls. */
  successRate: number | null;
  previousSuccessRate: number | null;
  topFailureReason: string | null;
  /** Share of this service's failures for the client in the range, 0 to 100. */
  topFailureShare: number | null;
  side: "our" | "user" | null;
  status: ClientStatus;
  /** The sentence behind the status (the card sentence when flagged). */
  reason: string;
}

export interface ServiceSignal extends Signal {
  service: string;
  /** What other clients using the service saw (success rate drops only), or null. */
  peerSentence: string | null;
}

export interface ChartPoint {
  start: string;
  end: string;
  value: number;
}

export interface ServiceProfileResult {
  transactions: number;
  successRate: number | null;
  services: ServiceProfile[];
  signals: ServiceSignal[];
  chart: { granularity: "day" | "week"; points: ChartPoint[] };
}

type Period = 0 | 1;
interface Tally {
  calls: [number, number];
  ok: [number, number];
  lastDay: string | null;
  failures: Map<string, { reason: string; category: CategoryId; n: number }>;
  peers: { calls: [number, number]; ok: [number, number]; clients: Set<string> };
}

const newTally = (): Tally => ({
  calls: [0, 0], ok: [0, 0], lastDay: null, failures: new Map(),
  peers: { calls: [0, 0], ok: [0, 0], clients: new Set() },
});
const pct = (ok: number, calls: number) => {
  const r = periodStats(calls, ok).successRate;
  return r === null ? null : r * 100;
};

export function buildServiceProfile(base: FailureBase, accounts: Set<string>, { range, days }: { range: DateRange; days: number }): ServiceProfileResult {
  const classify = signatureClassifier(base);
  const tallies = new Map<string, Tally>();
  const daily = new Map<string, number>();
  for (const [d, s, c, g, n] of base.rows) {
    const day = base.days[d];
    if (day > range.end) continue;
    const period: Period = day >= range.start ? 0 : 1;
    const service = base.services[s];
    const t = tallies.get(service) ?? newTally();
    tallies.set(service, t);
    const failure = classify(g, service);
    const ok = base.signatures[g].failed ? 0 : n;
    if (!accounts.has(base.clients[c])) {
      t.peers.calls[period] += n;
      t.peers.ok[period] += ok;
      // Count clients, not account names (a client can have several, Level 1 decision C-02).
      if (period === 0) t.peers.clients.add(clientKey(base.clients[c]).key);
      continue;
    }
    t.calls[period] += n;
    t.ok[period] += ok;
    if (!t.lastDay || day > t.lastDay) t.lastDay = day;
    if (period === 0) {
      daily.set(day, (daily.get(day) ?? 0) + n);
      if (failure && !failure.excluded) {
        const f = t.failures.get(failure.key) ?? { reason: failure.reason, category: failure.category, n: 0 };
        f.n += n;
        t.failures.set(failure.key, f);
      }
    }
  }

  const services: ServiceProfile[] = [];
  // Each signal with its service's earlier volume, the tie-break between signals of equal severity.
  const signals: [ServiceSignal, number][] = [];
  for (const [name, t] of tallies) {
    if (t.calls[0] === 0 && t.calls[1] === 0) continue;
    const facts = {
      previous: { calls: t.calls[1], successful: t.ok[1] },
      current: { calls: t.calls[0], successful: t.ok[0] },
      lastActiveDay: t.lastDay,
      rangeEnd: range.end,
      days,
      subject: serviceLabel(name),
    };
    const { status, signals: found } = evaluate(facts);
    // Excluded legacy rows are not failure reasons, so they are not in the share's total either.
    const failed = [...t.failures.values()].reduce((a, f) => a + f.n, 0);
    const top = [...t.failures.values()].sort((a, b) => b.n - a.n)[0];
    const topCounted = top && failed > 0;
    services.push({
      name,
      volume: t.calls[0],
      previousVolume: t.calls[1],
      volumeChangePct: changePct(t.calls[0], t.calls[1]),
      successRate: pct(t.ok[0], t.calls[0]),
      previousSuccessRate: pct(t.ok[1], t.calls[1]),
      topFailureReason: topCounted ? top.reason : null,
      topFailureShare: topCounted ? (top.n / failed) * 100 : null,
      side: topCounted ? (SIDE[top.category] ?? null) : null,
      status,
      reason: statusReason(status, found, days),
    });
    if (found[0]) {
      signals.push([{ ...found[0], service: name, peerSentence: found[0].id === "qualityDrop" ? peerSentence(serviceLabel(name), t) : null }, t.calls[1]]);
    }
  }

  services.sort((a, b) => b.volume - a.volume || b.previousVolume - a.previousVolume || a.name.localeCompare(b.name));
  const ordered = signals
    .sort(([a, wa], [b, wb]) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || wb - wa || a.service.localeCompare(b.service))
    .map(([s]) => s);
  const transactions = services.reduce((a, s) => a + s.volume, 0);
  const successful = [...tallies.values()].reduce((a, t) => a + t.ok[0], 0);
  return {
    transactions,
    successRate: pct(successful, transactions),
    services,
    signals: ordered.slice(0, cfg.maxServiceCards),
    chart: chartPoints(range, days, daily),
  };
}

/** Facts only: what the other clients using the service saw over the same two periods. */
function peerSentence(service: string, t: Tally): string | null {
  if (t.peers.clients.size < cfg.peerMinClients) return null;
  const now = pct(t.peers.ok[0], t.peers.calls[0]);
  const before = pct(t.peers.ok[1], t.peers.calls[1]);
  if (now === null || before === null) return null;
  const change = pointsChange(now, before);
  if (change <= -cfg.qualityDropPts) return `Other clients using ${service} also dropped, to ${formatPercent(now)}.`;
  if (change >= cfg.qualityDropPts) return `Other clients using ${service} rose to ${formatPercent(now)}.`;
  return `Other clients using ${service} stayed at ${formatPercent(now)}.`;
}

/** One point per day, or per weeklyStepDays from the start of the range when it is longer than dailyChartMaxDays. */
function chartPoints(range: DateRange, days: number, daily: Map<string, number>): ServiceProfileResult["chart"] {
  const step = days > cfg.dailyChartMaxDays ? cfg.weeklyStepDays : 1;
  const points: ChartPoint[] = [];
  for (let i = 0; i < days; i += step) {
    const start = addDays(range.start, i);
    const end = addDays(range.start, Math.min(i + step, days) - 1);
    let value = 0;
    for (let d = start; d <= end; d = addDays(d, 1)) value += daily.get(d) ?? 0;
    points.push({ start, end, value });
  }
  return { granularity: step === 1 ? "day" : "week", points };
}

/** "12 Dec 2026: 1,630 transactions" or "3 to 9 Nov 2026: 12,345 transactions". */
export function pointLabel(p: ChartPoint): string {
  return `${formatRange({ start: p.start, end: p.end })}: ${p.value.toLocaleString("en-US")} transactions`;
}

/** The services table row ID for a service: attention cards jump to it. */
export const rowId = (service: string) => `service-${service}`;
