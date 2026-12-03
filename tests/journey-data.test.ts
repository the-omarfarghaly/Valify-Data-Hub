import { describe, expect, it } from "vitest";
import { lastFullWeekEnd, latestSnapshotFile, snapshotProvider, summaryRowsToRaw } from "@/lib/data/journey";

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
});
