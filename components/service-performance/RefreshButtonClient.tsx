"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { refreshData } from "@/app/service-performance/actions";
import s from "@/components/pulse/pulse.module.css";

// One automatic refresh per loaded document (guards against effects running twice in development).
let reloadHandled = false;

/** True when this document was loaded by the browser's reload (F5, Cmd+R, the reload button). */
function isBrowserReload(): boolean {
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return nav?.type === "reload";
}

/**
 * Refresh (project owner, 2026-11-30): "Refresh now" and a browser reload both clear the cached
 * BigQuery results and query BigQuery again, so the "Updated" time changes. Filter changes and
 * links still use the 12-hour cache, to keep query cost down.
 */
export function RefreshButtonClient() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const refresh = () =>
    startTransition(async () => {
      await refreshData();
      router.refresh();
    });

  useEffect(() => {
    if (reloadHandled || !isBrowserReload()) return;
    reloadHandled = true;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <button type="button" className={`pp-btn ${s.linkBtn}`} disabled={pending} onClick={refresh} aria-live="polite">
      {pending ? "Refreshing from BigQuery" : "Refresh now"}
    </button>
  );
}
