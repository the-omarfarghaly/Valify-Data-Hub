/**
 * Write a SYNTHETIC fixture (made-up clients, made-up counts) for the "no client needs attention"
 * state: every client steady, so no card shows. Real data had flagged clients in every range tried.
 *
 *   npx tsx --conditions=react-server .claude/skills/verify-product-pulse/scripts/synthetic-no-flags.ts <dir> <today>
 *
 * Writes the default view's two fixtures (Last 30 days, production) into <dir>. Launch with
 * PP_FIXTURE_DIR=<dir> PP_TODAY=<today>. Never mix this folder with real fixtures.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fixtureKey } from "../../../../lib/bigquery/fixtures";
import { parseClientsUrl, tierWindow } from "../../../../lib/clients/range";
import { CLIENTS_SQL, INTEGRATION_SQL } from "../../../../lib/clients/sql";

const [dir, today] = process.argv.slice(2);
if (!dir || !today) {
  console.error("Usage: synthetic-no-flags.ts <dir> <today YYYY-MM-DD>");
  process.exit(1);
}
const { range } = parseClientsUrl({}, today);
const tier = tierWindow(today);
const day = range.end;
const row = (account: string, service: string, calls: number) => ({
  account, service, calls_current: calls, ok_current: Math.round(calls * 0.97), calls_previous: calls, ok_previous: Math.round(calls * 0.97),
  calls_tier: calls * 3, last_day: day, last_at: `${day}T12:00:00Z`,
});
const rows = [
  row("Synthetic client 1", "ocr", 52_000), row("Synthetic client 1", "otp", 18_000),
  row("Synthetic client 2", "ocr", 9_400), row("Synthetic client 2", "liveness_detection", 7_100),
  row("Synthetic client 3", "ocr", 2_300),
];
const params = { environment: "production", start_date: range.start, end_date: range.end, tier_start: tier.start, tier_end: tier.end, tz: "Africa/Cairo" };
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, `${fixtureKey(CLIENTS_SQL, params)}.json`), JSON.stringify(rows));
writeFileSync(path.join(dir, `${fixtureKey(INTEGRATION_SQL, { environment: "production", tier_start: tier.start, tier_end: tier.end })}.json`), "[]");
console.log(`Wrote synthetic no-flags fixtures for ${range.start} to ${range.end} in ${dir}`);
