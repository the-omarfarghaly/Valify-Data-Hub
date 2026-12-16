/**
 * Print a page query with its parameters written in, and the fixture file name the app will read
 * when PP_FIXTURE_DIR is set (lib/bigquery/fixtures.ts). Run the printed SQL read-only in BigQuery,
 * then save the rows with scripts/fixture-save.ts.
 *
 *   npx tsx --conditions=react-server scripts/fixture-sql.ts clients '{"environment":"production",...}'
 *   add --key to print only the fixture key
 *
 * `--conditions=react-server` lets the script import the server-only data modules.
 */
import { fixtureKey, inlineParams } from "../lib/bigquery/fixtures";
import { CLIENTS_SQL, INTEGRATION_SQL, LIFETIME_SQL } from "../lib/clients/sql";
import { FAILURES_SQL } from "../lib/data/failures";
import { SERVICE_PERFORMANCE_SQL } from "../lib/data/service-performance";

const QUERIES: Record<string, string> = {
  clients: CLIENTS_SQL,
  "clients-integration": INTEGRATION_SQL,
  "clients-lifetime": LIFETIME_SQL,
  failures: FAILURES_SQL,
  "service-performance": SERVICE_PERFORMANCE_SQL,
};

const keyOnly = process.argv.includes("--key");
const [name, json] = process.argv.slice(2).filter((a) => a !== "--key");
const sql = QUERIES[name];
if (!sql || !json) {
  console.error(`Usage: fixture-sql.ts <${Object.keys(QUERIES).join("|")}> '<params as JSON>'`);
  process.exit(1);
}
const params = JSON.parse(json) as Record<string, string>;
if (keyOnly) {
  console.log(fixtureKey(sql, params));
} else {
  console.log(`-- fixture file: ${fixtureKey(sql, params)}.json`);
  console.log(inlineParams(sql, params).trim());
}
