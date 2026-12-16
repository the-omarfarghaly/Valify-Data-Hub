import { RefreshButton } from "@/components/service-performance/RefreshButton";
import { logQueryFailure } from "@/lib/bigquery/errors";
import { getClientsPortfolio, type ClientsPortfolio } from "@/lib/data/clients";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { formatCairoDateTime } from "@/lib/dates";
import { rangeToQuery, type ClientsFilters } from "@/lib/clients/range";
import { ClientsError } from "./ClientsStates";
import { ClientsView } from "./ClientsView";
import c from "./clients.module.css";

/** Load the portfolio; log the cause on failure (the page shows a plain message). */
export async function loadPortfolio(env: Environment, range: DateRange, tier: DateRange): Promise<ClientsPortfolio | null> {
  try {
    return await getClientsPortfolio(env, range, tier);
  } catch (err) {
    logQueryFailure("Clients Portfolio", err);
    return null;
  }
}

/** Summary line, cards and list, or the error or empty state. */
export async function ClientsResults({ filters, tier }: { filters: ClientsFilters; tier: DateRange }) {
  const data = await loadPortfolio(filters.env, filters.range, tier);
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

function UpdatedLine({ queriedAt }: { queriedAt: string }) {
  return (
    <p className={c.updated}>
      <span>Updated {formatCairoDateTime(queriedAt)} (Cairo time)</span>
      <RefreshButton />
    </p>
  );
}
