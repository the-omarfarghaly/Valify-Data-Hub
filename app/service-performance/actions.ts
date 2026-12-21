"use server";

import { assertRefresh } from "@/lib/auth/guard";
import { refreshAll } from "@/lib/bigquery";

/** Clears cached BigQuery results so the next render queries fresh data. Admins only. */
export async function refreshData(): Promise<void> {
  await assertRefresh();
  refreshAll();
}
