/**
 * Which client a Client Profile link ID names. Listed clients (calls in the selected or previous
 * period) come from the portfolio; any other client is found in the lifetime list of account names,
 * so a client with no recent calls still gets a page ("No transactions for this client").
 */
import { clientKey, slugify } from "./client-accounts";
import { findClient, normalizeClientId, type PortfolioClient } from "./portfolio";

/** One row of LIFETIME_SQL. */
export interface LifetimeRow {
  account: string;
  first_at: string;
  last_at: string;
}

export interface ClientIdentity {
  id: string;
  name: string;
  accounts: string[];
  /** The account name with the latest call: the one other pages filter by. */
  mainAccount: string;
  firstAt: string | null;
  lastAt: string | null;
}

export function resolveClient(rawId: string, listed: PortfolioClient[], lifetime: LifetimeRow[]): ClientIdentity | null {
  const id = normalizeClientId(rawId);
  if (id === null) return null;
  const known = findClient(listed, rawId);
  const accounts = known ? known.accounts : lifetime.filter((r) => slugify(clientKey(r.account).key) === id).map((r) => r.account);
  if (accounts.length === 0) return null;
  const rows = lifetime.filter((r) => accounts.includes(r.account));
  const latest = [...rows].sort((a, b) => b.last_at.localeCompare(a.last_at))[0];
  return {
    id: known?.id ?? id,
    name: known?.name ?? clientKey(latest?.account ?? accounts[0]).name,
    accounts: [...accounts].sort((a, b) => a.localeCompare(b)),
    // Listed: Level 1's main account (most calls in the range); otherwise the latest account.
    mainAccount: known?.mainAccount ?? latest?.account ?? accounts[0],
    firstAt: rows.length ? rows.map((r) => r.first_at).sort()[0] : null,
    lastAt: latest?.last_at ?? null,
  };
}
