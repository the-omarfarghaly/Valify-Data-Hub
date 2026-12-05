import { describe, expect, it } from "vitest";
import { readSql, renderSql, SNAPSHOT_SQL_FILES } from "@/lib/journey/sql";

const PARAMS = { start_day: "2026-09-07", end_day: "2026-12-01", data_end: "2026-12-03", spec_from: "2026-11-02", spec_to: "2026-12-01" };

describe("journey SQL files", () => {
  it("render with literal dates and leave no parameter behind", () => {
    for (const f of Object.values(SNAPSHOT_SQL_FILES)) {
      const out = renderSql(readSql(f), PARAMS);
      expect(out).not.toMatch(/@[a-z_]+/);
      expect(out).toContain("'2026-09-07'");
    }
  });
  it("refuses a missing or unsafe parameter", () => {
    expect(() => renderSql("SELECT @x", {})).toThrow(/Missing/);
    expect(() => renderSql("SELECT @x", { x: "1'; DROP" })).toThrow(/YYYY-MM-DD/);
  });
  it("are read-only and never write", () => {
    for (const f of Object.values(SNAPSHOT_SQL_FILES)) {
      const body = readSql(f).replace(/--[^\n]*/g, "");
      expect(body).not.toMatch(/\b(insert|update|delete|merge|drop|create|alter|truncate)\b/i);
    }
  });
});

describe("summary table SQL", () => {
  it("the page read is a single read-only SELECT", async () => {
    const { assertReadOnly } = await import("@/lib/bigquery/client");
    expect(() => assertReadOnly(readSql("summary_read.sql"))).not.toThrow();
  });
});
