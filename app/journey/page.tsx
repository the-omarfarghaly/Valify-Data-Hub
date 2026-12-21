import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth/guard";
import Link from "next/link";
import { Footnotes, JourneyEmpty, JourneyNotice } from "@/components/journey/JourneyStates";
import { JourneyFilters } from "@/components/journey/JourneyFilters";
import { JourneyTable } from "@/components/journey/JourneyTable";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { DataAsOf, LiveFallbackNotice } from "@/components/journey/DataAsOf";
import { getJourney, journeyToday } from "@/lib/data/journey";
import { formatDay, formatRange, todayCairo } from "@/lib/dates";
import { buildPageModel } from "@/lib/journey/page-model";
import { journeyQuery, parseJourneyFilters } from "@/lib/journey/period";
import s from "@/components/pulse/pulse.module.css";
import j from "@/components/journey/journey.module.css";

export const metadata: Metadata = {
  title: "Journey: Product Pulse",
};

export const dynamic = "force-dynamic";

// The live source can run the BigQuery queries during this request (D-21).
export const maxDuration = 300;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function JourneyPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAccess("/journey");
  const params = await searchParams;
  const data = await getJourney();
  const { snapshot } = data;
  const f = parseJourneyFilters(params, snapshot.weeks);
  const today = journeyToday(todayCairo());
  const m = buildPageModel(snapshot, f, data.names, today);
  const envLabel = f.env === "production" ? "Production" : "Stage";
  const compareLabel = m.prev ? formatRange(m.prev) : "the earlier period";

  return (
    <div className={s.page}>
      <PulseHeader
        current="journey"
        title="Journey"
        lead="Where sessions stop, and which clients are most affected."
        aside={<DataAsOf data={data} />}
      />
      <JourneyFilters
        env={f.env}
        period={f.period}
        source={f.source}
        cur={m.cur}
        prev={m.prev}
        min={snapshot.weeks[0]}
        max={snapshot.dataThrough}
        client={f.client}
      />
      <main className={s.main}>
        <LiveFallbackNotice data={data} />
        {m.stale && (
          <JourneyNotice
            kind="stale"
            title={`This data is ${m.ageDays} days old`}
            body={`Snapshot of ${formatDay(m.dataThrough)}. Updated when the weekly run or the snapshot script runs.`}
          />
        )}
        {m.empty ? (
          <JourneyEmpty envLabel={envLabel} href={journeyQuery({ env: f.env, period: "4w", source: "all" }) || "/journey"} />
        ) : (
          <>
            <p className={j.summarySentence}>{m.sentence}</p>
            {!m.prev && (
              <JourneyNotice
                kind="info"
                title="Can't compare"
                body="The snapshot has no earlier weeks of the same length, so no status can be set. Pick a shorter or later period."
              />
            )}
            {f.client && (
              <p className={j.summarySentence} data-testid="journey-client-filter">
                {m.rows.length ? `Showing ${f.client} only.` : `Journey has no sessions for ${f.client} in this period.`}{" "}
                <Link className="pp-focus" href={`/journey${journeyQuery({ ...f, open: null, client: null, ...(f.period === "custom" ? { from: m.cur.start, to: m.cur.end } : {}) })}`}>
                  Show all clients
                </Link>
              </p>
            )}
            <JourneyTable
              key={`${f.env}:${f.period}:${f.cur.from}:${f.cur.to}:${f.source}:${f.client ?? ""}`}
              rows={m.rows}
              panels={m.panels}
              initialOpen={f.open}
              compareLabel={compareLabel}
            />
          </>
        )}
        <Footnotes items={[`Snapshot of ${formatDay(m.dataThrough)}. Updated when the weekly run or the snapshot script runs.`, ...m.footnotes]} />
      </main>
    </div>
  );
}
