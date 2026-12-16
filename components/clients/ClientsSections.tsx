import { RefreshButton } from "@/components/service-performance/RefreshButton";
import { getClientsPortfolio, type ClientsPortfolio } from "@/lib/data/clients";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { formatCairoDateTime } from "@/lib/dates";
import { rangeToQuery, type ClientsFilters } from "@/lib/clients/range";
import { ClientsError } from "./ClientsStates";
import { ClientsView } from "./ClientsView";
import c from "./clients.module.css";

/** Load the portfolio; log the cause on failure (the page shows a plain message). */
export async function loadPortfolio(env: Environment, range: DateRange, days: number, tier: DateRange): Promise<ClientsPortfolio | null> {
  try {
    return await getClientsPortfolio(env, range, days, tier);
  } catch (err) {
    const msg = String((err as Error)?.message ?? err);
    // invalid_grant / invalid_rapt: the personal Google login expired (HANDOVER 7.1).
    const hint = /invalid_grant|invalid_rapt|reauth/i.test(msg) ? " (Google login expired: renew GOOGLE_SERVICE_ACCOUNT_KEY)" : "";
    console.error(`Clients Portfolio query failed${hint}`, err);
    return null;
  }
}

/** Summary line, cards and list, or the error or empty state. */
export async function ClientsResults({ filters, tier }: { filters: ClientsFilters; tier: DateRange }) {
  const data = await loadPortfolio(filters.env, filters.range, filters.days, tier);
  if (!data) return <ClientsError />;
  if (data.clients.length === 0) {
    return (
      <p className={c.empty} data-testid="clients-empty">
        No client activity in this date range.
      </p>
    );
  }
  return (
    <>
      <ClientsView clients={data.clients} summary={data.summary} days={filters.days} linkQuery={rangeToQuery(filters)} />
      <UpdatedLine queriedAt={data.queriedAt} />
    </>
  );
}

export function UpdatedLine({ queriedAt }: { queriedAt: string }) {
  return (
    <p className={c.updated}>
      <span>Updated {formatCairoDateTime(queriedAt)} (Cairo time)</span>
      <RefreshButton />
    </p>
  );
}
