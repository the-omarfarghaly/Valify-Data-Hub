import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth/guard";
import { Suspense } from "react";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { Results, UpdatedLine, UpdatedLineFallback } from "@/components/service-performance/DataSections";
import { Filters } from "@/components/pulse/Filters";
import { LoadingState } from "@/components/service-performance/States";
import { todayCairo } from "@/lib/dates";
import { parseFilters } from "@/lib/service-performance/filters";
import { parseSort } from "@/lib/service-performance/sort";
import s from "@/components/pulse/pulse.module.css";

export const metadata: Metadata = {
  title: "Service health: Product Pulse",
};

// Filters come from the URL, so every request renders fresh; BigQuery results are cached (12 hours).
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ServicePerformancePage({ searchParams }: { searchParams: SearchParams }) {
  await requireAccess("/service-performance");
  const today = todayCairo();
  const params = await searchParams;
  const { env, period, range } = parseFilters(params, today);
  const sort = parseSort(params);
  const key = `${env}:${range.start}:${range.end}`;

  return (
    <div className={s.page}>
      <PulseHeader
        current="service-performance"
        title="Service health"
        lead="See which services are working worse or better than before."
        meta={
          <Suspense key={key} fallback={<UpdatedLineFallback />}>
            <UpdatedLine env={env} range={range} />
          </Suspense>
        }
      />
      <Filters key={`${key}:${period}`} env={env} period={period} range={range} today={today} keepParams={["sort", "dir"]} />
      <main className={s.main}>
        {/* A new key per filter set shows the loading state on every filter change. */}
        <Suspense key={key} fallback={<LoadingState />}>
          <Results env={env} period={period} range={range} sort={sort} />
        </Suspense>
      </main>
    </div>
  );
}
