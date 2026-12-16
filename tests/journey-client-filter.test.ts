import { describe, expect, it } from "vitest";
import names from "@/data/journey/names.json";
import snapshot from "@/data/journey/snapshot-2026-11-29.json";
import { buildPageModel } from "@/lib/journey/page-model";
import { journeyQuery, parseJourneyFilters } from "@/lib/journey/period";
import type { JourneyNames, JourneySnapshot } from "@/lib/journey/types";

const snap = snapshot as unknown as JourneySnapshot;

// The Client Profile links to Journey filtered to one client (?client=), so the user lands on that
// client's rows. The filter matches the client, not the exact account name (Level 1 decision C-02).
describe("Journey client filter", () => {
  it("reads and writes ?client=", () => {
    const f = parseJourneyFilters({ client: "klivvr-CF" }, snap.weeks);
    expect(f.client).toBe("klivvr-CF");
    expect(parseJourneyFilters({}, snap.weeks).client).toBeNull();
    expect(journeyQuery({ env: "production", period: "4w", source: "all", client: "Nawy Partners" })).toBe("?client=Nawy+Partners");
  });

  it("shows only that client's rows, including rows under its earlier account name", () => {
    const all = buildPageModel(snap, parseJourneyFilters({}, snap.weeks), names as JourneyNames, "2026-12-01");
    const one = buildPageModel(snap, parseJourneyFilters({ client: "klivvr-CF" }, snap.weeks), names as JourneyNames, "2026-12-01");
    expect(all.rows.length).toBeGreaterThan(10);
    expect(one.rows.length).toBeGreaterThan(0);
    expect(one.rows.every((r) => r.clientLabel === "Klivvr")).toBe(true);
    expect(one.rows.length).toBe(all.rows.filter((r) => r.clientLabel === "Klivvr").length);
  });

  it("shows no rows for a client Journey does not know", () => {
    const m = buildPageModel(snap, parseJourneyFilters({ client: "No Such Client" }, snap.weeks), names as JourneyNames, "2026-12-01");
    expect(m.rows).toEqual([]);
  });
});
