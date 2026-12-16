import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { fixtureDir, fixtureKey, inlineParams, readFixture } from "@/lib/bigquery/fixtures";

// The local fixture source lets the verify skill run pages without a BigQuery credential.
// It must never switch on in a production build, and a missing fixture must fail loudly.
describe("fixture source", () => {
  it("is used only outside production builds and only when a folder is set", () => {
    expect(fixtureDir({ NODE_ENV: "development", PP_FIXTURE_DIR: "/tmp/f" })).toBe("/tmp/f");
    expect(fixtureDir({ NODE_ENV: "production", PP_FIXTURE_DIR: "/tmp/f" })).toBeNull();
    expect(fixtureDir({ NODE_ENV: "development" })).toBeNull();
  });

  it("gives the same key for the same query whatever the parameter order", () => {
    const a = fixtureKey("SELECT 1", { b: "2", a: "1" });
    expect(a).toBe(fixtureKey("SELECT 1", { a: "1", b: "2" }));
    expect(a).toMatch(/^[0-9a-f]{16}$/);
    expect(a).not.toBe(fixtureKey("SELECT 1", { a: "1", b: "3" }));
  });

  it("reads saved rows, and names the missing key when there is no file", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "pp-fixture-"));
    const key = fixtureKey("SELECT 1", { a: "1" });
    writeFileSync(path.join(dir, `${key}.json`), JSON.stringify([{ n: 1 }]));
    expect(readFixture(dir, "SELECT 1", { a: "1" })).toEqual([{ n: 1 }]);
    expect(() => readFixture(dir, "SELECT 1", { a: "2" })).toThrow(/No local fixture/);
  });

  it("writes parameters as quoted literals so the query can be run by hand", () => {
    expect(inlineParams("WHERE e = @environment AND d >= DATE(@start_date)", { environment: "production", start_date: "2026-11-16" })).toBe(
      "WHERE e = 'production' AND d >= DATE('2026-11-16')",
    );
    expect(inlineParams("@tz, @tz_x", { tz: "Africa/Cairo", tz_x: "x" })).toBe("'Africa/Cairo', 'x'");
  });
});
