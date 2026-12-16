/**
 * Save BigQuery rows as a local fixture (lib/bigquery/fixtures.ts).
 *
 *   npx tsx scripts/fixture-save.ts <dir> <key> <result.json> [--cols a,b,c]
 *
 * <result.json> is either a plain JSON array of row objects, or a BigQuery REST result
 * ({ schema, rows: [{ f: [{ v }] }] }) whose single STRING cell holds a JSON array of row objects
 * (the query wraps its rows with TO_JSON_STRING(ARRAY_AGG(...)) so the result stays one cell).
 * With --cols, each array item is one "a|b|c" line instead of an object (smaller results): values
 * are split on "|", "null" becomes null, and whole numbers become numbers.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const colsAt = process.argv.indexOf("--cols");
const cols = colsAt > 0 ? process.argv[colsAt + 1].split(",") : null;
const [dir, key, file] = process.argv.slice(2).filter((_, i, a) => a[i] !== "--cols" && a[i - 1] !== "--cols");
if (!dir || !/^[0-9a-f]{16}$/.test(key ?? "") || !file) {
  console.error("Usage: fixture-save.ts <dir> <16-hex key> <result.json>");
  process.exit(1);
}
const input = JSON.parse(readFileSync(file, "utf8"));
const items: unknown[] = Array.isArray(input) ? input : JSON.parse(input.rows[0].f[0].v);
const cell = (v: string) => (v === "null" ? null : /^-?\d+$/.test(v) ? Number(v) : v);
const rows = cols
  ? (items as string[]).map((line) => Object.fromEntries(line.split("|").map((v, i) => [cols[i], cell(v)])))
  : items;
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, `${key}.json`), JSON.stringify(rows));
console.log(`Saved ${rows.length} rows to ${path.join(dir, `${key}.json`)}`);
