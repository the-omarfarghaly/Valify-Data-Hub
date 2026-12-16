import type { Journey } from "./types";

// Uses the fixture for production, 16 Nov to 15 Dec 2026 (see SKILL.md, Fixtures).
const RANGE = "period=custom&from=2026-11-16&to=2026-12-15";

export const servicePerformanceJourneys: Record<string, Journey> = {
  /** Open the page on a fixed range, sort by Calls, check the table and the URL. */
  "service-performance": async ({ page, base, check, shot }) => {
    await page.goto(`${base}/service-performance?${RANGE}`);
    await page.getByRole("heading", { level: 1, name: "Service health" }).waitFor();
    const table = page.getByRole("table");
    await table.waitFor();
    const rows = await table.locator("tbody tr").count();
    check(rows === 18, `table shows the 18 services in the fixture (saw ${rows})`);
    await page.getByRole("button", { name: /^Calls/ }).click();
    await page.waitForURL(/sort=calls/);
    const first = (await table.locator("tbody tr").first().innerText()).toLowerCase();
    check(first.startsWith("ocr"), "sorting by Calls puts ocr (670,764 calls) first");
    await shot("service-performance");
  },
};
