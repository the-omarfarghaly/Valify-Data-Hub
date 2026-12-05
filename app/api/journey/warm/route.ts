import { NextResponse } from "next/server";
import { getJourney } from "@/lib/data/journey";

/**
 * Weekly run (decision D-21), called by the Vercel cron in vercel.json every Monday. It loads the
 * Journey data once, so the queries for the new week run here instead of on a reader's first visit.
 * It never forces a run: when the week is already cached, it costs nothing.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET() {
  const d = await getJourney();
  return NextResponse.json({ source: d.source, dataThrough: d.snapshot.dataThrough, queriedAt: d.snapshot.queriedAt, fallback: d.fallback !== null });
}
