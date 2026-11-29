"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { refreshData } from "@/app/service-performance/actions";
import s from "@/components/pulse/pulse.module.css";

/** On-demand refresh (decision 2026-11-29). Results otherwise refresh every 12 hours. */
export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className={`pp-btn ${s.linkBtn}`}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await refreshData();
          router.refresh();
        })
      }
    >
      {pending ? "Refreshing" : "Refresh now"}
    </button>
  );
}
