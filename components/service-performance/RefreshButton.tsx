import { getIdentity } from "@/lib/auth/guard";
import { canRefresh } from "@/lib/auth/rules";
import { RefreshButtonClient } from "./RefreshButtonClient";

/**
 * "Refresh now" runs BigQuery, so only admins and super admins see it (owner decision, 2026-12-21).
 * Viewers still get fresh data from the 12-hour cache. The server action checks the role again.
 */
export async function RefreshButton() {
  const id = await getIdentity();
  if (id.state !== "ok" || !canRefresh(id.role)) return null;
  return <RefreshButtonClient />;
}
