import { describe, expect, it } from "vitest";
import { LIVE_LIMITS, lastFullWeekEnd, latestSnapshotFile, loadLive, snapshotProvider, summaryRowsToRaw, type LiveRunner } from "@/lib/data/journey";
import { assertReadOnly } from "@/lib/bigquery/client";
import { SNAPSHOT_SQL_FILES, readSql } from "@/lib/journey/sql";

describe("Journey data layer", () => {
  it("finds and loads the newest committed snapshot", async () => {
    expect(latestSnapshotFile()).toMatch(/^snapshot-\d{4}-\d{2}-\d{2}\.json$/);
    const s = await snapshotProvider.load();
    expect(s.version).toBe(1);
    expect(s.weeks.length).toBeGreaterThan(0);
  });

  it("turns summary rows into the builder's raw rows", () => {
    const sig = ["production", "B", "2026-11-02", "true", "complete_success", "true", "", "ocr", "", "true", "true",
      "", "", "", "", "", "", "", "", "", "", "", "", "", ""];
    const raw = summaryRowsToRaw([
      { section: "sig", fields: sig, n: 5 },
      { section: "dur", fields: ["production", "B", "2026-11-02", "ocr", "ocr", "3"], n: 2 },
      { section: "client", fields: ["production", "B", "Org"], n: 5 },
      { section: "app:back", fields: ["production", "B", "2026-11-02", "true", "complete_success", "true", "false", "false", "false"], n: 1 },
    ]);
    expect(raw.sig[0]).toMatchObject({ bundle: "B", seq: "ocr", n: 5 });
    expect(raw.dur[0]).toMatchObject({ bucket: "3", n: 2 });
    expect(raw.clients[0]).toMatchObject({ org: "Org", n: 5 });
    expect(raw.app.back[0].at(-1)).toBe("1");
  });

  it("finds the last full week", () => {
    expect(lastFullWeekEnd("2026-12-03")).toBe("2026-11-29"); // Thursday
    expect(lastFullWeekEnd("2026-11-30")).toBe("2026-11-29"); // Monday
    expect(lastFullWeekEnd("2026-11-29")).toBe("2026-11-22"); // Sunday: that week is not over
  });

  describe("live source (D-21)", () => {
    const sig = ["production", "B", "2026-11-23", "false", "complete_success", "true", "", "ocr", "", "true", "true",
      "", "", "", "", "", "", "", "", "", "", "", "", "", "", "150"].join("\t");
    const rows: Record<string, Record<string, unknown>[]> = {
      server: [{ part: 0, sig }],
      timing: [{ part: 0, dur: null, clients: "production\tB\tOrg Real Name\t150", still_open: "production\t3" }],
      app: [],
      ocrstop: [],
    };
    function fake(bytes: number) {
      const calls = { dry: 0, run: [] as string[], params: [] as Record<string, string>[] };
      const runner: LiveRunner = {
        dryRun: async (_sql, params) => {
          calls.dry++;
          calls.params.push(params);
          return bytes;
        },
        run: async (key) => {
          calls.run.push(key);
          return { rows: rows[key], billed: 1e9 };
        },
      };
      return { runner, calls };
    }

    it("dry-runs every query, then runs them and builds the snapshot with real names", async () => {
      const { runner, calls } = fake(5e9);
      const r = await loadLive("2026-11-29", "2026-12-05", new Set(["X"]), runner);
      expect(calls.dry).toBe(4);
      expect(calls.run.sort()).toEqual(["app", "ocrstop", "server", "timing"]);
      expect(calls.params[0]).toMatchObject({ start_day: "2026-09-07", end_day: "2026-12-01", data_end: "2026-12-05" });
      expect(r.snapshot.dataThrough).toBe("2026-11-29");
      expect(r.snapshot.weeks).toHaveLength(12);
      expect(Object.values(r.names.clients)).toContain("Org Real Name");
      expect(r.billedBytes).toBe(4e9);
    });

    it("refuses before spending anything when a query would pass 20 GB", async () => {
      const { runner, calls } = fake(LIVE_LIMITS.perQuery + 1);
      await expect(loadLive("2026-11-29", "2026-12-05", new Set(["X"]), runner)).rejects.toThrow(/over the 20 GB limit/);
      expect(calls.run).toHaveLength(0);
    });

    it("refuses when the run would pass the total limit", async () => {
      // Four queries under 20 GB each cannot pass 80 GB, so check the total rule with a lower total.
      const { runner, calls } = fake(15e9);
      await expect(loadLive("2026-11-29", "2026-12-05", new Set(["X"]), runner, { perQuery: 20e9, total: 50e9 })).rejects.toThrow(/over the 50 GB limit/);
      expect(calls.run).toHaveLength(0);
    });

    it("needs the product bundle list", async () => {
      await expect(loadLive("2026-11-29", "2026-12-05", new Set(), fake(1).runner)).rejects.toThrow(/JOURNEY_PRODUCT_BUNDLES/);
    });

    it("sends only read-only SQL", () => {
      for (const f of Object.values(SNAPSHOT_SQL_FILES)) expect(() => assertReadOnly(readSql(f))).not.toThrow();
      expect(() => assertReadOnly("-- a call\nSELECT 1; DROP TABLE x")).toThrow();
      expect(() => assertReadOnly("WITH a AS (SELECT 1) SELECT * FROM a -- first call\n")).not.toThrow();
    });
  });
});
