import Link from "next/link";
import type { Metadata } from "next";
import { ClientDetail } from "@/components/clients/ClientDetail";
import { loadPortfolio } from "@/components/clients/ClientsSections";
import { ClientsError } from "@/components/clients/ClientsStates";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { todayCairo } from "@/lib/dates";
import { findClient } from "@/lib/clients/portfolio";
import { parseClientsUrl, rangeToQuery, tierWindow } from "@/lib/clients/range";
import s from "@/components/pulse/pulse.module.css";
import c from "@/components/clients/clients.module.css";

export const metadata: Metadata = {
  title: "Client: Product Pulse",
};

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ clientId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Level 2 stub. Reads the same cached portfolio as /clients, so the numbers agree. */
export default async function ClientPage({ params, searchParams }: Props) {
  const today = todayCairo();
  const [{ clientId }, query] = await Promise.all([params, searchParams]);
  const filters = parseClientsUrl(query, today);
  const data = await loadPortfolio(filters.env, filters.range, tierWindow(today));
  const client = data ? findClient(data.clients, clientId) : undefined;
  const back = `/clients${rangeToQuery(filters) ? `?${rangeToQuery(filters)}` : ""}`;

  return (
    <div className={s.page}>
      <PulseHeader current="clients" title={client?.name ?? "Client"} art={false} />
      <main className={c.main} style={{ gap: 24 }}>
        <Link className={`pp-focus ${c.textLink}`} href={back} data-testid="back-to-clients">
          Back to all clients
        </Link>
        {!data && <ClientsError />}
        {data && !client && (
          <p className={c.empty} data-testid="client-not-found">
            No client with this ID has calls in this date range.
          </p>
        )}
        {client && <ClientDetail client={client} filters={filters} />}
      </main>
    </div>
  );
}
