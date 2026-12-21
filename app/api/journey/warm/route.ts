import { NextResponse } from "next/server";
import { isCronRequest } from "@/lib/auth/cron";
import { getJourney } from "@/lib/data/journey";

/**
 * Weekly run (decision D-21), called by the Vercel cron in vercel.json every Monday. It loads the
 * Journey data once, so the queries for the new week run here instead of on a reader's first visit.
 * It never forces a run: when the week is already cached, it costs nothing.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
  // Only Vercel's scheduler may start this run (about 44.8 GB a run).
  if (!isCronRequest(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const d = await getJourney();
  return NextResponse.json({ source: d.source, dataThrough: d.snapshot.dataThrough, queriedAt: d.snapshot.queriedAt, fallback: d.fallback !== null });
}
