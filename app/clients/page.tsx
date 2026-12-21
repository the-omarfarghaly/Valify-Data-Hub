import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth/guard";
import { Suspense } from "react";
import { ClientsResults } from "@/components/clients/ClientsSections";
import { ClientsLoading } from "@/components/clients/ClientsStates";
import { HeaderControls } from "@/components/clients/HeaderControls";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { todayCairo } from "@/lib/dates";
import { parseClientsUrl, tierWindow } from "@/lib/clients/range";
import s from "@/components/pulse/pulse.module.css";
import c from "@/components/clients/clients.module.css";

export const metadata: Metadata = {
  title: "Clients Portfolio: Product Pulse",
};

// Filters come from the URL, so every request renders fresh; BigQuery results are cached (12 hours).
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ClientsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAccess("/clients");
  const today = todayCairo();
  const filters = parseClientsUrl(await searchParams, today);
  const key = `${filters.env}:${filters.range.start}:${filters.range.end}`;

  return (
    <div className={s.page}>
      <PulseHeader
        current="clients"
        title="Clients Portfolio"
        art={false}
        aside={<HeaderControls key={key} env={filters.env} preset={filters.preset} range={filters.range} today={today} />}
      />
      <main className={c.main}>
        {/* A new key per environment and range shows the loading state on every server filter change. */}
        <Suspense key={key} fallback={<ClientsLoading />}>
          <ClientsResults filters={filters} tier={tierWindow(today)} />
        </Suspense>
      </main>
    </div>
  );
}
