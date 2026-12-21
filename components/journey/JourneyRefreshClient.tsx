"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { refreshJourney } from "@/app/journey/actions";
import s from "@/components/pulse/pulse.module.css";

/**
 * Runs the Journey queries in BigQuery now (decision D-21). Unlike Service Performance, a browser
 * reload does not refresh: each run scans about 44.8 GB.
 */
export function JourneyRefreshClient() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const refresh = () =>
    startTransition(async () => {
      await refreshJourney();
      router.refresh();
    });
  return (
    <button type="button" className={`pp-btn ${s.linkBtn}`} disabled={pending} onClick={refresh} aria-live="polite">
      {pending ? "Refreshing from BigQuery, about a minute" : "Refresh now"}
    </button>
  );
}
