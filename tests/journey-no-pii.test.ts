/**
 * Acceptance check: committed Journey data holds no device IDs, no session IDs and no secrets, and
 * real names only in names.json and product-bundles.json (decisions D-05, D-23).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const DIR = path.join(process.cwd(), "data", "journey");
const committed = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith(".json") && !f.includes(".local.")) : [];

// Our own company's name appears in SDK event keys ("valify_SmileRequest"); it is not a client name.
const ALLOWED = new Set(["valify"]);
const NAME_FILES = new Set(["names.json", "product-bundles.json"]);

describe("committed Journey data", () => {
  it("has at least one snapshot", () => {
    expect(committed.some((f) => f.startsWith("snapshot-"))).toBe(true);
  });

  for (const file of committed) {
    const text = readFileSync(path.join(DIR, file), "utf8");

    it(`${file}: no hashed device ID, UUID or long numeric ID`, () => {
      expect(text).not.toMatch(/[0-9a-f]{64}/i);
      expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
      expect(text).not.toMatch(/"\d{9,}"/);
    });

    it(`${file}: no credential`, () => {
      expect(text).not.toMatch(/private_key|client_secret|refresh_token|BEGIN [A-Z ]*KEY/);
    });

    // names.json and product-bundles.json hold real names on purpose (owner decision D-23). Every
    // other file, the snapshot included, keeps keys only.
    if (NAME_FILES.has(file)) continue;

    it(`${file}: no real client or bundle name`, () => {
      const namesFile = path.join(DIR, "names.json");
      expect(existsSync(namesFile)).toBe(true);
      const names = JSON.parse(readFileSync(namesFile, "utf8")) as { clients: Record<string, string>; bundles: Record<string, string> };
      const values = [...Object.values(names.clients), ...Object.values(names.bundles)].filter(
        (v) => v.length >= 4 && !ALLOWED.has(v.toLowerCase()),
      );
      const hits = values.filter((v) => text.includes(v));
      expect(hits).toEqual([]);
    });
  }
});
