import "server-only";
import { cache } from "react";
import { cached, runQuery } from "@/lib/bigquery";
import { clientKey } from "@/lib/clients/client-accounts";
import { resolveClient, type ClientIdentity, type LifetimeRow } from "@/lib/clients/identity";
import type { IntegrationType } from "@/lib/clients/portfolio";
import { buildServiceProfile, type ServiceProfileResult } from "@/lib/clients/profile";
import { LIFETIME_SQL } from "@/lib/clients/sql";
import type { Tier } from "@/lib/clients/tier";
import { daysInRange } from "@/lib/dates";
import { getClientsPortfolio } from "./clients";
import { getFailureBase } from "./failures";
import { ENVIRONMENTS, type DateRange, type Environment } from "./service-performance-types";

/**
 * Client Profile data. Reuses two cached results (no new copy of their logic):
 * - the Clients Portfolio (importance, API or SDK, status rules), and
 * - the Failures base (calls per day, service, client and failure reason), shared with /failures.
 * Plus one small cached query: first and last call per account name, all time (about 1.7 GB).
 */

export type ClientProfileData =
  | { kind: "not_found" }
  | {
      kind: "found";
      client: ClientIdentity;
      tier: Tier;
      integrationType: IntegrationType;
      profile: ServiceProfileResult;
      /** When BigQuery was queried for the services (cache time, not data time). */
      queriedAt: string;
    };

const lifetimeQuery = cached(
  "clients:lifetime:v1",
  async (env: Environment) => {
    if (!ENVIRONMENTS.includes(env)) throw new Error(`Unknown environment: ${env}`);
    return runQuery<LifetimeRow>(LIFETIME_SQL, { environment: env });
  },
  ["clients"],
);

const perRequest = cache(async (env: Environment, start: string, end: string, tierStart: string, tierEnd: string, rawId: string) => {
  const range = { start, end };
  const [portfolio, base, lifetime] = await Promise.all([
    getClientsPortfolio(env, range, { start: tierStart, end: tierEnd }),
    getFailureBase(env, range),
    lifetimeQuery(env),
  ]);
  const client = resolveClient(rawId, portfolio.clients, lifetime);
  if (!client) return { kind: "not_found" } as const;
  const key = clientKey(client.accounts[0]).key;
  const listed = portfolio.clients.find((c) => c.id === client.id);
  return {
    kind: "found",
    client,
    tier: listed?.tier ?? portfolio.tiers[key] ?? "C",
    integrationType: listed?.integrationType ?? (portfolio.sdkKeys.includes(key) ? "sdk" : "api"),
    profile: buildServiceProfile(base, new Set(client.accounts), { range, days: daysInRange(range) }),
    queriedAt: base.queriedAt,
  } as const;
});

/** One client's page data for an environment and range, or not_found for an unknown ID. */
export function getClientProfile(env: Environment, range: DateRange, tier: DateRange, rawId: string): Promise<ClientProfileData> {
  return perRequest(env, range.start, range.end, tier.start, tier.end, rawId);
}
