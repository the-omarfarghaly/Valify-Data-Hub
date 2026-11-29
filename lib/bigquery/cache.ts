import "server-only";
import { unstable_cache, revalidateTag } from "next/cache";

/** Cached results refresh every 12 hours (decision 2026-11-29), or on demand via refreshAll(). */
export const REVALIDATE_SECONDS = 12 * 60 * 60;
export const BIGQUERY_TAG = "bigquery";

/**
 * Wrap a data function so its results are cached per argument set.
 * `key` must be unique per data function. Arguments are part of the cache key.
 */
export function cached<Args extends unknown[], R>(
  key: string,
  fn: (...args: Args) => Promise<R>,
  extraTags: string[] = [],
) {
  return unstable_cache(fn, [key], { revalidate: REVALIDATE_SECONDS, tags: [BIGQUERY_TAG, ...extraTags] });
}

/** Drop every cached BigQuery result. Call from a server action behind the refresh button. */
export function refreshAll(): void {
  revalidateTag(BIGQUERY_TAG);
}
