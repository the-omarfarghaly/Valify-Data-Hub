"use server";

import { refreshAll } from "@/lib/bigquery";

/** Clears cached BigQuery results so the next render queries fresh data. */
export async function refreshData(): Promise<void> {
  refreshAll();
}
