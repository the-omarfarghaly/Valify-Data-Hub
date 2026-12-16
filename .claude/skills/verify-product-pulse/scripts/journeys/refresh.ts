import { readFileSync } from "node:fs";
import path from "node:path";
import { open } from "./clients";
import type { Ctx, Journey } from "./types";

// Proves "Refresh now" and a browser reload query BigQuery again instead of serving the 12-hour
// cache: runQuery logs one "BigQuery query <id>" line per call it really makes (cache hits never
// reach it), so the count in this run's server log must rise after each refresh and not after a
// plain visit. Fixture runs go through the same runQuery.
const LOG_ROOT = path.resolve(".verify");

function queriesSoFar(base: string): number {
  const port = new URL(base).port;
  return (readFileSync(path.join(LOG_ROOT, `${port}.log`), "utf8").match(/BigQuery query [0-9a-f]{16}:/g) ?? []).length;
}

async function refreshCheck({ page, base, check }: Ctx, url: string, label: string, minQueries: number) {
  await open(page, `${base}${url}`);
  await page.waitForTimeout(500);
  const warm = queriesSoFar(base);
  await open(page, `${base}${url}`);
  await page.waitForTimeout(500);
  check(queriesSoFar(base) === warm, `${label}: a normal visit uses the cache (no new BigQuery query)`);

  const button = page.getByRole("button", { name: "Refresh now" });
  await button.click();
  await page.getByRole("button", { name: "Refreshing from BigQuery" }).waitFor({ state: "detached", timeout: 60_000 });
  await page.waitForTimeout(500);
  const afterClick = queriesSoFar(base);
  check(afterClick - warm >= minQueries, `${label}: "Refresh now" ran ${afterClick - warm} BigQuery queries (at least ${minQueries})`);

  await page.reload();
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.waitForTimeout(3000);
  const afterReload = queriesSoFar(base);
  check(afterReload - afterClick >= minQueries, `${label}: a browser reload ran ${afterReload - afterClick} BigQuery queries`);
}

export const refreshJourneys: Record<string, Journey> = {
  // Clients rows + SDK use.
  "refresh-clients": (ctx) => refreshCheck(ctx, "/clients", "Clients Portfolio", 2),
  // Clients rows + SDK use + Failures base + lifetime.
  "refresh-profile": (ctx) => refreshCheck(ctx, "/clients/safe-live-bundle", "Client Profile", 4),
};
