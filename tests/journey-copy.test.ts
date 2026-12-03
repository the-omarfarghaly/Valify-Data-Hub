/**
 * Acceptance check: banned words and characters in Journey copy (prompt copy rules).
 * Scans every Journey source file that holds page text, comments included, so a banned word
 * cannot slip in through a label built in code.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOTS = ["app/journey", "components/journey", "lib/journey", "config/journey.ts"];
const BANNED: [RegExp, string][] = [
  [/\busers\b/i, "users"],
  [/\bpeople\b/i, "people"],
  [/\bfunnel/i, "funnel"],
  [/\bleak/i, "leak"],
  [/\bhealth\b/i, "health"],
  [/\bon fire\b/i, "on fire"],
  [/—/, "em dash"],
  [/–/, "en dash"],
];

function files(p: string): string[] {
  const full = path.join(process.cwd(), p);
  if (statSync(full).isFile()) return [full];
  return readdirSync(full).flatMap((f) => files(path.join(p, f)));
}

describe("Journey copy", () => {
  const all = ROOTS.flatMap(files).filter((f) => /\.(tsx?|css)$/.test(f));
  it("scans the Journey files", () => expect(all.length).toBeGreaterThan(10));
  for (const f of all) {
    it(`${path.relative(process.cwd(), f)} has no banned word`, () => {
      const text = readFileSync(f, "utf8");
      const hits = BANNED.filter(([re]) => re.test(text)).map(([, name]) => name);
      expect(hits).toEqual([]);
    });
  }
});
