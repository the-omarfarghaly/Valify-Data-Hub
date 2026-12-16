"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { rangeToQuery, type RangePreset } from "@/lib/clients/range";

/** Browser-side list parameters that survive an environment or date range change. */
const KEEP = ["q", "importance", "show", "sort", "dir"];

/** Navigate to new server filters (environment, date range), keeping the list view parameters. */
export function useClientsNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const go = (next: { env: Environment; preset: RangePreset; range?: DateRange }) => {
    const q = new URLSearchParams(rangeToQuery(next));
    const current = new URLSearchParams(window.location.search);
    for (const k of KEEP) {
      const v = current.get(k);
      if (v) q.set(k, v);
    }
    const qs = q.toString();
    startTransition(() => router.push(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false }));
  };
  return { go, pending };
}

/**
 * Replace the browser-side list parameters in the URL without a server round trip. The state must
 * be null: Next.js skips syncing useSearchParams when it is handed its own history state.
 */
export function replaceSearch(search: string) {
  window.history.replaceState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}`);
}
