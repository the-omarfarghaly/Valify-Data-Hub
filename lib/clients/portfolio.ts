/**
 * Clients Portfolio model: BigQuery rows (one per account name and service) to one entry per
 * client, with importance, status, signals and services, plus the page summary. Pure.
 */
import type { DateRange } from "@/lib/data/service-performance-types";
import { periodStats } from "@/lib/data/service-performance-types";
import { addDays, cairoDate } from "@/lib/dates";
import { clientKey, isHandoverKey, slugify } from "./client-accounts";
import type { LifetimeRow } from "./identity";
import { clientsConfig } from "./clients.config";
import { evaluate, type ClientStatus, type Signal } from "./signals";
import { assignTiers, TIER_ORDER, type Tier } from "./tier";

/** One row of CLIENTS_SQL. Counts may arrive as strings from BigQuery. */
export interface ClientRow {
  account: string;
  service: string;
  calls_current: number;
  ok_current: number;
  calls_previous: number;
  ok_previous: number;
  calls_tier: number;
  last_day: string | null;
  last_at: string | null;
}

export interface ClientService {
  name: string;
  volume: number;
  /** Share of the client's volume in the selected range, 0 to 100. */
  sharePct: number;
}

export type IntegrationType = "sdk" | "api";

export interface PortfolioClient {
  id: string;
  name: string;
  /** Account names in the data that make up this client. */
  accounts: string[];
  /** The account name with the most calls in the selected range (links to pages that filter by account). */
  mainAccount: string;
  tier: Tier;
  /** Calls in the importance window (last 90 complete days). */
  tierVolume: number;
  totalVolume: number;
  previousVolume: number;
  /** null when there were no calls in the previous period. */
  volumeChangePct: number | null;
  /** Selected range, 0 to 100. null with no calls. */
  successRate: number | null;
  status: ClientStatus;
  /** Strongest first. The first one is the reason shown on cards and status tooltips. */
  signals: Signal[];
  services: ClientService[];
  lastActiveAt: string | null;
  integrationType: IntegrationType;
  /** 1 for the client with the most calls in the range. Fixed, so it stays the same when the list is filtered. */
  rank: number;
}

export interface PortfolioSummary {
  activeClients: number;
  flaggedCount: number;
  /** Clients needing attention that churned (no calls for churnDays or more). */
  churnedCount: number;
  /** Share of the selected range's volume made by the largest clients (topShareCount), 0 to 100. null with no volume. */
  top5VolumeShare: number | null;
}

interface Acc {
  key: string;
  name: string;
  fixedName: boolean;
  /** Account name to [calls in the selected range, calls in all three windows]. */
  accounts: Map<string, [number, number]>;
  cur: { calls: number; successful: number };
  prev: { calls: number; successful: number };
  tier: number;
  services: Map<string, number>;
  lastDay: string | null;
  lastAt: string | null;
  sdk: boolean;
  /** Added from the lifetime list: no calls in either period, last call churnDays to churnLookbackDays ago. */
  churned?: boolean;
}

const max = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : a > b ? a : b);

export function buildPortfolio(
  rows: ClientRow[],
  sdkAccounts: string[],
  { range, days }: { range: DateRange; days: number },
  /** First and last call per account name, all time: adds clients that churned 60 to 365 days ago. */
  lifetime: LifetimeRow[] = [],
): { clients: PortfolioClient[]; summary: PortfolioSummary; tiers: Record<string, Tier>; sdkKeys: string[] } {
  const sdk = new Set(sdkAccounts.map((a) => clientKey(a).key));
  const groups = new Map<string, Acc>();
  for (const r of rows) {
    const { key, name } = clientKey(r.account);
    let g = groups.get(key);
    if (!g) {
      g = {
        key, name, fixedName: isHandoverKey(key), accounts: new Map(), services: new Map(),
        cur: { calls: 0, successful: 0 }, prev: { calls: 0, successful: 0 }, tier: 0, lastDay: null, lastAt: null, sdk: sdk.has(key),
      };
      groups.set(key, g);
    }
    const cur = Number(r.calls_current);
    const all = cur + Number(r.calls_previous) + Number(r.calls_tier);
    const [accCur, accAll] = g.accounts.get(r.account.trim()) ?? [0, 0];
    g.accounts.set(r.account.trim(), [accCur + cur, accAll + all]);
    g.cur.calls += cur;
    g.cur.successful += Number(r.ok_current);
    g.prev.calls += Number(r.calls_previous);
    g.prev.successful += Number(r.ok_previous);
    g.tier += Number(r.calls_tier);
    if (cur > 0) g.services.set(r.service, (g.services.get(r.service) ?? 0) + cur);
    g.lastDay = max(g.lastDay, r.last_day);
    g.lastAt = max(g.lastAt, r.last_at);
  }

  addChurned(groups, lifetime, range, sdk);
  const tiers = assignTiers(new Map([...groups.values()].map((g) => [g.key, g.tier])));
  const listed = [...groups.values()]
    .filter((g) => g.cur.calls > 0 || g.prev.calls > 0 || g.churned)
    .sort((a, b) => b.cur.calls - a.cur.calls || a.key.localeCompare(b.key));

  const usedIds = new Set<string>();
  const clients = listed.map((g): PortfolioClient => {
    const { status, signals } = evaluate({ previous: g.prev, current: g.cur, lastActiveDay: g.lastDay, rangeEnd: range.end, days });
    const rate = periodStats(g.cur.calls, g.cur.successful).successRate;
    const byCalls = [...g.accounts.entries()].sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]);
    return {
      id: uniqueId(slugify(g.key), usedIds),
      // Case-only variants show the account name with the most calls.
      name: g.fixedName ? g.name : byCalls[0][0],
      accounts: [...g.accounts.keys()].sort((a, b) => a.localeCompare(b)),
      mainAccount: byCalls[0][0],
      tier: tiers.get(g.key) ?? "C",
      tierVolume: g.tier,
      totalVolume: g.cur.calls,
      previousVolume: g.prev.calls,
      volumeChangePct: changePct(g.cur.calls, g.prev.calls),
      successRate: rate === null ? null : rate * 100,
      status,
      signals,
      services: [...g.services.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([name, volume]) => ({ name, volume, sharePct: (volume / g.cur.calls) * 100 })),
      lastActiveAt: g.lastAt,
      integrationType: g.sdk ? "sdk" : "api",
      rank: 0,
    };
  });
  clients.forEach((c, i) => (c.rank = i + 1));

  const total = clients.reduce((a, c) => a + c.totalVolume, 0);
  const top5 = clients.slice(0, clientsConfig.topShareCount).reduce((a, c) => a + c.totalVolume, 0);
  return {
    clients,
    // For clients that are not listed (Client Profile): importance and SDK use by client key.
    tiers: Object.fromEntries(tiers),
    sdkKeys: [...sdk].sort(),
    summary: {
      activeClients: clients.filter((c) => c.totalVolume > 0).length,
      flaggedCount: clients.filter(isFlagged).length,
      churnedCount: clients.filter((c) => c.status === "churned").length,
      top5VolumeShare: total > 0 ? (top5 / total) * 100 : null,
    },
  };
}

export const isFlagged = (c: PortfolioClient) => c.status === "churned" || c.status === "at_risk" || c.status === "declining";

/** Flagged clients for the cards: most important first, then most severe, then largest. */
export function attentionClients(clients: PortfolioClient[], limit: number): PortfolioClient[] {
  const severity = (c: PortfolioClient) => (c.status === "declining" ? 1 : 0);
  return clients
    .filter(isFlagged)
    .sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || severity(a) - severity(b) || b.tierVolume - a.tierVolume || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** A link ID from the URL in the form client IDs use, or null when it is malformed. */
export function normalizeClientId(rawId: string): string | null {
  try {
    return encodeURIComponent(decodeURIComponent(rawId));
  } catch {
    return null;
  }
}

/** The client for a link ID. A malformed ID finds nothing instead of throwing. */
export function findClient(clients: PortfolioClient[], rawId: string): PortfolioClient | undefined {
  const id = normalizeClientId(rawId);
  return id === null ? undefined : clients.find((c) => c.id === id);
}

/** Change in percent from the previous period, or null with no earlier calls. */
export const changePct = (current: number, previous: number) => (previous > 0 ? ((current - previous) / previous) * 100 : null);

function uniqueId(base: string, used: Set<string>): string {
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
  used.add(id);
  return id;
}

/** Add clients with no calls in either period whose last call (all time) was churnDays to churnLookbackDays ago. */
function addChurned(groups: Map<string, Acc>, lifetime: LifetimeRow[], range: DateRange, sdk: Set<string>) {
  const latest = new Map<string, { name: string; fixed: boolean; account: string; at: string }>();
  for (const r of lifetime) {
    const { key, name } = clientKey(r.account);
    const seen = latest.get(key);
    if (!seen || r.last_at > seen.at) latest.set(key, { name, fixed: isHandoverKey(key), account: r.account.trim(), at: r.last_at });
  }
  const newest = addDays(range.end, -clientsConfig.churnDays);
  const oldest = addDays(range.end, -clientsConfig.churnLookbackDays);
  for (const [key, l] of latest) {
    const day = cairoDate(l.at);
    const g = groups.get(key);
    if (g && (g.cur.calls > 0 || g.prev.calls > 0)) continue;
    if (day > newest || day < oldest) continue;
    groups.set(key, {
      ...(g ?? { key, name: l.name, fixedName: l.fixed, accounts: new Map([[l.account, [0, 0]]]), services: new Map(), cur: { calls: 0, successful: 0 }, prev: { calls: 0, successful: 0 }, tier: 0, sdk: sdk.has(key) }),
      lastDay: day,
      lastAt: l.at,
      churned: true,
    });
  }
}
