import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth/guard";
import { Suspense } from "react";
import { Filters } from "@/components/pulse/Filters";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { FailuresResults, FailuresUpdatedLine } from "@/components/failures/FailuresSections";
import { FailuresLoading } from "@/components/failures/FailuresStates";
import { ServiceFilter } from "@/components/failures/ServiceFilter";
import { UpdatedLineFallback } from "@/components/service-performance/DataSections";
import { todayCairo } from "@/lib/dates";
import { FAILURES_PARAMS, parseView } from "@/lib/failures/url";
import { parseFilters } from "@/lib/service-performance/filters";
import s from "@/components/pulse/pulse.module.css";

export const metadata: Metadata = {
  title: "Failures: Product Pulse",
};

// Filters come from the URL, so every request renders fresh; BigQuery results are cached (12 hours).
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function FailuresPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAccess("/failures");
  const today = todayCairo();
  const params = await searchParams;
  const { env, period, range } = parseFilters(params, today);
  const view = parseView(params);
  const dataKey = `${env}:${range.start}:${range.end}`;
  const key = `${dataKey}:${view.service}`;

  return (
    <div className={s.page}>
      <PulseHeader
        current="failures"
        title="Failures"
        lead="Why are transactions failing, and who can fix it?"
        meta={
          <Suspense key={dataKey} fallback={<UpdatedLineFallback />}>
            <FailuresUpdatedLine env={env} range={range} />
          </Suspense>
        }
      />
      <Filters key={`${key}:${period}`} env={env} period={period} range={range} today={today} keepParams={FAILURES_PARAMS}>
        <Suspense fallback={null}>
          <ServiceFilter env={env} range={range} value={view.service} />
        </Suspense>
      </Filters>
      <main className={s.main}>
        {/* A new key per filter set shows the loading state on every server filter change. */}
        <Suspense key={key} fallback={<FailuresLoading />}>
          <FailuresResults env={env} period={period} range={range} view={view} />
        </Suspense>
      </main>
    </div>
  );
}
