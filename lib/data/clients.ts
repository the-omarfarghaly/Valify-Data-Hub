import "server-only";
import { cache } from "react";
import { cached, runQuery } from "@/lib/bigquery";
import { buildPortfolio, type ClientRow, type PortfolioClient, type PortfolioSummary } from "@/lib/clients/portfolio";
import type { LifetimeRow } from "@/lib/clients/identity";
import { CLIENTS_SQL, INTEGRATION_SQL, LIFETIME_SQL } from "@/lib/clients/sql";
import type { Tier } from "@/lib/clients/tier";
import { daysInRange, isIsoDate } from "@/lib/dates";
import { ENVIRONMENTS, TIMEZONE, type DateRange, type Environment } from "./service-performance-types";

/**
 * Clients Portfolio data. Two read-only queries, each cached for 12 hours:
 * - CLIENTS_SQL per environment, selected range and importance window (about 2.1 GB uncached);
 * - INTEGRATION_SQL per environment and importance window only (about 1.3 GB), so one run a day
 *   serves every date range.
 * Both pages (/clients and /clients/[clientId]) read the same cached result, so numbers agree.
 */

export interface ClientsPortfolio {
  clients: PortfolioClient[];
  summary: PortfolioSummary;
  /** Importance by client key, also for clients that are not listed. */
  tiers: Record<string, Tier>;
  /** Client keys with an SDK run in the importance window. */
  sdkKeys: string[];
  /** ISO time BigQuery was queried (cache time, not data time). */
  queriedAt: string;
}

function validate(env: Environment, ...ranges: DateRange[]) {
  if (!ENVIRONMENTS.includes(env)) throw new Error(`Unknown environment: ${env}`);
  for (const r of ranges) {
    if (!isIsoDate(r.start) || !isIsoDate(r.end) || r.start > r.end) throw new Error("Invalid date range");
  }
}

const rowsQuery = cached(
  "clients:rows:v1",
  async (env: Environment, range: DateRange, tier: DateRange) => {
    validate(env, range, tier);
    const rows = await runQuery<ClientRow>(CLIENTS_SQL, {
      environment: env,
      start_date: range.start,
      end_date: range.end,
      tier_start: tier.start,
      tier_end: tier.end,
      tz: TIMEZONE,
    });
    return { rows, queriedAt: new Date().toISOString() };
  },
  ["clients"],
);

const sdkQuery = cached(
  "clients:sdk:v1",
  async (env: Environment, tier: DateRange) => {
    validate(env, tier);
    const rows = await runQuery<{ account: string }>(INTEGRATION_SQL, { environment: env, tier_start: tier.start, tier_end: tier.end });
    return rows.map((r) => r.account);
  },
  ["clients"],
);

/** First and last call per account name, all time (about 1.7 GB, cached 12 hours). Shared with the Client Profile. */
export const lifetimeQuery = cached(
  "clients:lifetime:v1",
  async (env: Environment) => {
    if (!ENVIRONMENTS.includes(env)) throw new Error(`Unknown environment: ${env}`);
    return runQuery<LifetimeRow>(LIFETIME_SQL, { environment: env });
  },
  ["clients"],
);

const perRequest = cache(async (env: Environment, start: string, end: string, tierStart: string, tierEnd: string) => {
  const range = { start, end };
  const tier = { start: tierStart, end: tierEnd };
  // Stage lifetime: a production client that stopped but still uses its stage accounts is not churned.
  const stageEnv: Environment = "stage";
  const [{ rows, queriedAt }, sdk, lifetime, stageLifetime] = await Promise.all([
    rowsQuery(env, range, tier),
    sdkQuery(env, tier),
    lifetimeQuery(env),
    env === "production" ? lifetimeQuery(stageEnv) : Promise.resolve([]),
  ]);
  return { ...buildPortfolio(rows, sdk, { range, days: daysInRange(range) }, lifetime, stageLifetime), queriedAt };
});

/** Every client with calls in the selected or previous range, with the page summary. */
export function getClientsPortfolio(env: Environment, range: DateRange, tier: DateRange): Promise<ClientsPortfolio> {
  return perRequest(env, range.start, range.end, tier.start, tier.end);
}
