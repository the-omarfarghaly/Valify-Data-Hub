import Link from "next/link";
import { formatCairoDateTime, formatDay } from "@/lib/dates";
import type { JourneyData } from "@/lib/data/journey";
import { JourneyNotice } from "./JourneyStates";
import { JourneyRefresh } from "./JourneyRefresh";
import j from "./journey.module.css";

/** Header aside: what weeks the data covers, when it was queried, and Refresh on the live source. */
export function DataAsOf({ data }: { data: JourneyData }) {
  const live = data.source === "live";
  return (
    <>
      <span>
        Data as of {formatDay(data.snapshot.dataThrough)}. {live ? `Queried ${formatCairoDateTime(data.snapshot.queriedAt)}. Runs weekly.` : "Updated weekly."}
      </span>
      {live && <JourneyRefresh />}
      <Link className={`pp-focus ${j.link}`} href="/journey/how-we-count">
        How we count
      </Link>
    </>
  );
}

/** Shown when the live source failed and the committed snapshot is on screen instead. */
export function LiveFallbackNotice({ data }: { data: JourneyData }) {
  if (data.fallback === null) return null;
  return (
    <JourneyNotice
      kind="stale"
      title="Live data could not be loaded"
      body={`This is the committed snapshot of ${formatDay(data.snapshot.dataThrough)}. Try Refresh later; the reason is in the Vercel logs.`}
    />
  );
}
