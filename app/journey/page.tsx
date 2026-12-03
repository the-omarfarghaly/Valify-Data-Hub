import type { Metadata } from "next";
import Link from "next/link";
import { Footnotes, JourneyEmpty, JourneyNotice } from "@/components/journey/JourneyStates";
import { JourneyFilters } from "@/components/journey/JourneyFilters";
import { JourneyTable } from "@/components/journey/JourneyTable";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { getJourney, getJourneyNames, journeyToday } from "@/lib/data/journey";
import { formatDay, formatRange, todayCairo } from "@/lib/dates";
import { buildPageModel } from "@/lib/journey/page-model";
import { journeyQuery, parseJourneyFilters } from "@/lib/journey/period";
import s from "@/components/pulse/pulse.module.css";
import j from "@/components/journey/journey.module.css";

export const metadata: Metadata = {
  title: "Journey: Product Pulse",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function JourneyPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { snapshot } = await getJourney();
  const f = parseJourneyFilters(params, snapshot.weeks);
  const today = journeyToday(todayCairo());
  const m = buildPageModel(snapshot, f, getJourneyNames(), today);
  const envLabel = f.env === "production" ? "Production" : "Stage";
  const compareLabel = m.prev ? formatRange(m.prev) : "the earlier period";

  return (
    <div className={s.page}>
      <PulseHeader
        current="journey"
        title="Journey"
        lead="Where sessions stop, and which clients are most affected."
        aside={
          <>
            <span>Data as of {formatDay(m.dataThrough)}. Updated weekly.</span>
            <Link className={`pp-focus ${j.link}`} href="/journey/how-we-count">
              How we count
            </Link>
          </>
        }
      />
      <JourneyFilters
        env={f.env}
        period={f.period}
        source={f.source}
        cur={m.cur}
        prev={m.prev}
        min={snapshot.weeks[0]}
        max={snapshot.dataThrough}
      />
      <main className={s.main}>
        {m.stale && (
          <JourneyNotice
            kind="stale"
            title={`This data is ${m.ageDays} days old`}
            body={`Snapshot of ${formatDay(m.dataThrough)}. Updated when the snapshot script runs.`}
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
            <JourneyTable
              key={`${f.env}:${f.period}:${f.cur.from}:${f.cur.to}:${f.source}`}
              rows={m.rows}
              panels={m.panels}
              initialOpen={f.open}
              compareLabel={compareLabel}
            />
          </>
        )}
        <Footnotes items={[`Snapshot of ${formatDay(m.dataThrough)}. Updated when the snapshot script runs.`, ...m.footnotes]} />
      </main>
    </div>
  );
}
