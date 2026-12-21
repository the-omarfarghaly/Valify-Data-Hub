"use server";

import { revalidateTag } from "next/cache";
import { assertRefresh } from "@/lib/auth/guard";
import { JOURNEY_LIVE_TAG } from "@/lib/data/journey";

/**
 * Clears the cached live Journey result, so the next render runs the four snapshot queries again
 * (about 44.8 GB, decision D-21). Service Performance's refresh does not touch this cache.
 */
export async function refreshJourney(): Promise<void> {
  await assertRefresh();
  revalidateTag(JOURNEY_LIVE_TAG);
}
