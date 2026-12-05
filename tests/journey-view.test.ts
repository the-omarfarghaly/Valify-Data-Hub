import { describe, expect, it } from "vitest";
import { journeyQuery, parseJourneyFilters, previousSpan, snapToWeeks, spanDates } from "@/lib/journey/period";
import type { EnvSnapshot, RowDef, RowWeek } from "@/lib/journey/types";
import {
  buildTable,
  isStale,
  ordersFor,
  pct,
  reasonLabel,
  reasonsFor,
  rowDetail,
  sortRows,
  statusOf,
  stopsMostAt,
  sumRow,
  summarySentence,
} from "@/lib/journey/view";

const WEEKS = ["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"];

describe("period filters", () => {
  it("defaults to the last 4 full weeks against the 4 before (D-06)", () => {
    const weeks = ["2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26", ...WEEKS];
    const f = parseJourneyFilters({}, weeks);
    expect(f).toMatchObject({ env: "production", period: "4w", cur: { from: 4, to: 7 }, prev: { from: 0, to: 3 }, source: "all", open: null });
  });
  it("has no comparison when the snapshot does not reach back far enough", () => {
    expect(parseJourneyFilters({}, WEEKS).prev).toBeNull();
    expect(parseJourneyFilters({ period: "1w" }, WEEKS).prev).toEqual({ from: 2, to: 2 });
  });
  it("snaps a custom range to the whole weeks it overlaps", () => {
    expect(snapToWeeks(WEEKS, "2026-11-04", "2026-11-17")).toEqual({ from: 0, to: 2 });
    expect(snapToWeeks(WEEKS, "2027-01-01", "2027-01-31")).toBeNull();
    const f = parseJourneyFilters({ period: "custom", from: "2026-11-10", to: "2026-11-29" }, WEEKS);
    expect(f.cur).toEqual({ from: 1, to: 3 });
    expect(spanDates(WEEKS, f.cur)).toEqual({ start: "2026-11-09", end: "2026-11-29" });
  });
  it("ignores bad values", () => {
    const f = parseJourneyFilters({ env: "prod'", source: "x", open: "<script>", period: "custom", from: "x", to: "y" }, WEEKS);
    expect(f).toMatchObject({ env: "production", source: "all", open: null, period: "4w" });
  });
  it("keeps links short", () => {
    expect(journeyQuery({ env: "production", period: "4w", source: "all" })).toBe("");
    expect(journeyQuery({ env: "stage", period: "1w", source: "app", open: "c01-b01-p1" })).toBe("?env=stage&period=1w&source=app&open=c01-b01-p1");
    expect(previousSpan({ from: 0, to: 0 })).toBeNull();
  });
});

function week(p: Partial<RowWeek>): RowWeek {
  return {
    sessions: 0, notStarted: 0, passed: 0, failed: 0, stopped: 0, reach: [0, 0], stopAt: [0, 0, 0],
    fullPath: 0, retried: 0, app: { android: 0, ios: 0, both: 0 }, ends: {}, svc: {}, dur: {}, ...p, orders: p.orders ?? {},
  };
}
const ROW: RowDef = { id: "c01-b01-p1", bundleKey: "b01", clientKey: "c01", kind: "product", steps: ["ocr", "liveness_detection"], prefix: false };

function env(weeksOf: (RowWeek | null)[], hasApp = false): EnvSnapshot {
  return {
    stillOpen: 0,
    excluded: [],
    clients: [{ key: "c01", bundleKeys: ["b01"] }],
    bundles: [{ key: "b01", clientKey: "c01", index: 1, hasApp, multiProduct: false }],
    rows: [ROW],
    rowWeeks: { [ROW.id]: weeksOf },
    appWeeks: {},
  };
}

describe("status (D-04)", () => {
  it("needs 100 sessions in both periods", () => {
    expect(statusOf({ sessions: 99, share: 0.5 }, { sessions: 500, share: 0.9 })).toBe("cant_compare");
    expect(statusOf({ sessions: 500, share: 0.5 }, null)).toBe("cant_compare");
  });
  it("uses a 2-point change in passed share", () => {
    expect(statusOf({ sessions: 100, share: 0.48 }, { sessions: 100, share: 0.5 })).toBe("worse");
    expect(statusOf({ sessions: 100, share: 0.49 }, { sessions: 100, share: 0.5 })).toBe("stable");
    expect(statusOf({ sessions: 100, share: 0.52 }, { sessions: 100, share: 0.5 })).toBe("better");
  });
});

describe("table", () => {
  const prev = week({ sessions: 200, passed: 120, notStarted: 20, stopped: 60, reach: [180, 120], stopAt: [20, 60, 0] });
  const cur = week({ sessions: 200, passed: 100, notStarted: 20, stopped: 80, reach: [180, 100], stopAt: [20, 80, 0] });
  const e = env([prev, cur]);

  it("sums weeks and computes share, change and status", () => {
    const [r] = buildTable(e, { from: 1, to: 1 }, { from: 0, to: 0 }, "all", null);
    expect(r).toMatchObject({ clientLabel: "Client 01", productLabel: "OCR › Liveness", sessions: 200, passedShare: 0.5, status: "worse" });
    expect(r.changePts).toBeCloseTo(-10);
    expect(r.stopLabel).toBe("After OCR");
    expect(sumRow(e.rowWeeks[ROW.id], { from: 0, to: 1 }, 2)!.passed).toBe(220);
  });

  it("uses real names only when they are given", () => {
    const [r] = buildTable(e, { from: 1, to: 1 }, null, "all", { clients: { c01: "Name" }, bundles: {} });
    expect(r.clientLabel).toBe("Name");
    expect(r.status).toBe("cant_compare");
  });

  it("filters by data source", () => {
    expect(buildTable(e, { from: 1, to: 1 }, null, "app", null)).toHaveLength(0);
    expect(buildTable(env([prev, cur], true), { from: 1, to: 1 }, null, "app", null)).toHaveLength(1);
  });

  it("leaves out rows with no session in the period", () => {
    expect(buildTable(env([prev, null]), { from: 1, to: 1 }, null, "all", null)).toHaveLength(0);
  });

  it("sorts worst first by default", () => {
    const rows = buildTable(e, { from: 1, to: 1 }, { from: 0, to: 0 }, "all", null);
    const a = { ...rows[0], id: "a", status: "better" as const };
    const b = { ...rows[0], id: "b", status: "cant_compare" as const };
    expect(sortRows([b, a, rows[0]], "status", "desc").map((r) => r.status)).toEqual(["worse", "better", "cant_compare"]);
  });

  it("ranks Worse rows by passed sessions lost, not by points", () => {
    const [r] = buildTable(e, { from: 1, to: 1 }, { from: 0, to: 0 }, "all", null);
    expect(r.lostPasses).toBe(20); // (0.6 - 0.5) x 200
    const small = { ...r, id: "small", changePts: -30, lostPasses: 5 };
    const big = { ...r, id: "big", changePts: -3, lostPasses: 900 };
    expect(sortRows([small, big], "status", "desc").map((x) => x.id)).toEqual(["big", "small"]);
  });

  it("gives rows that cannot be compared a reason and keeps them last when sorting by change", () => {
    const [none] = buildTable(e, { from: 1, to: 1 }, null, "all", null);
    expect(none.compareNote).toBe("No earlier data");
    const tiny = env([week({ sessions: 50, passed: 40, stopAt: [0, 10, 0] }), week({ sessions: 50, passed: 10, stopAt: [0, 40, 0] })]);
    const [few] = buildTable(tiny, { from: 1, to: 1 }, { from: 0, to: 0 }, "all", null);
    expect(few).toMatchObject({ status: "cant_compare", compareNote: "Fewer than 100 sessions", lostPasses: 0 });
    const grew = env([week({ sessions: 50, passed: 40, stopAt: [0, 10, 0] }), week({ sessions: 500, passed: 100, stopAt: [0, 400, 0] })]);
    expect(buildTable(grew, { from: 1, to: 1 }, { from: 0, to: 0 }, "all", null)[0].compareNote).toBe("Fewer than 100 sessions in the earlier period");
    const [w] = buildTable(e, { from: 1, to: 1 }, { from: 0, to: 0 }, "all", null);
    const cc = { ...few, id: "cc", changePts: 42 };
    for (const dir of ["asc", "desc"] as const) expect(sortRows([cc, w], "change", dir).map((x) => x.id)).toEqual([w.id, "cc"]);
  });

  it("adds the caveat and the most common stop at a step when most stop before the first step", () => {
    const f = env([prev, week({ sessions: 200, passed: 100, notStarted: 20, stopped: 80, reach: [100, 90], stopAt: [70, 10, 20] })]);
    const rows = buildTable(f, { from: 1, to: 1 }, { from: 0, to: 0 }, "all", null);
    expect(summarySentence(rows, f, { from: 1, to: 1 }, 1, false)).toContain(
      "The most common place to stop was before the first step (cause not confirmed), 70% of sessions that did not pass. At a step, it was at the last step (Liveness), 20% of sessions that did not pass.",
    );
  });

  it("never rounds a part up to the whole", () => {
    expect(pct(0.9998)).toBe(">99%");
    expect(pct(0.9998, 1)).toBe(">99.9%");
    expect(pct(1)).toBe("100%");
    expect(pct(0.995)).toBe(">99%");
  });

  it("writes the summary sentence from the template", () => {
    const rows = buildTable(e, { from: 1, to: 1 }, { from: 0, to: 0 }, "all", null);
    expect(summarySentence(rows, e, { from: 1, to: 1 }, 1, false)).toBe(
      "In the last full week, 1 of 1 clients that can be compared passed a smaller share of sessions than the week before, led by Client 01 (about 20 fewer passed). The most common place to stop was after OCR, 80% of sessions that did not pass.",
    );
    expect(summarySentence([], e, { from: 1, to: 1 }, 1, false)).toBe("No sessions in this period.");
  });
});

describe("stops and reasons", () => {
  it("names the place for single-step rows and no step for no-order rows", () => {
    expect(stopsMostAt({ ...ROW, steps: ["ocr"] }, week({ stopAt: [1, 3] })).label).toBe("At OCR, did not pass");
    expect(stopsMostAt({ ...ROW, steps: ["ocr"] }, week({ stopAt: [3, 1] })).label).toBe("Before the first step");
    expect(stopsMostAt({ ...ROW, steps: [] }, week({ stopAt: [1] })).label).toBe("No steps to compare");
    expect(stopsMostAt(ROW, week({ stopAt: [5, 1, 9] })).label).toBe("At the last step (Liveness), did not pass");
  });

  it("shows top reasons, then no reason, at the step where most stopped", () => {
    const w = week({
      sessions: 100,
      stopAt: [0, 50, 0],
      ends: { ocr: { "1:4002": 10, "6:liveness_detection": 20, "4:id_validity": 5, "5": 1, "7": 14 } },
    });
    const r = reasonsFor(ROW, w, 1)!;
    expect(r.title).toBe("Why sessions ended at OCR");
    expect(r.top.map((x) => x.key)).toEqual(["6:liveness_detection", "1:4002", "4:id_validity"]);
    expect(r.noReason).toMatchObject({ n: 14 });
    expect(r.distinct).toBe(5);
    expect(r.total).toBe(50);
  });

  it("explains stops before the first step", () => {
    const r = reasonsFor(ROW, week({ notStarted: 30, stopAt: [33, 0, 0] }), 0)!;
    expect(r.top.map((x) => [x.key, x.n])).toEqual([["nocall", 30], ["order", 3]]);
  });

  it("builds step bars as a share of all sessions and of the step before", () => {
    const d = rowDetail(ROW, week({ sessions: 200, notStarted: 20, passed: 100, stopped: 80, reach: [180, 90], stopAt: [20, 80, 0], fullPath: 90, retried: 18 }));
    expect(d.bars.map((b) => [b.n, b.ofAll, b.ofPrev])).toEqual([[200, 1, 1], [180, 0.9, 0.9], [90, 0.45, 0.5]]);
    expect(d.highlight).toBe(1);
    expect(d.followedShare).toBe(0.5);
    expect(d.retriedShare).toBe(0.1);
  });
});

describe("service orders", () => {
  it("lists the orders sessions took, most first, marks the expected flow and sums the rest", () => {
    const w = week({
      sessions: 1110,
      passed: 900,
      orders: { "ocr>liveness_detection": [1000, 850], ocr: [100, 50], "": [6, 0], "liveness_detection>ocr": [4, 0] },
    });
    const r = ordersFor(ROW, w, 2);
    expect(r.top.map((o) => [o.steps.join(" › "), o.sessions, o.passed, o.expected])).toEqual([
      ["OCR › Liveness", 1000, 850, true],
      ["OCR", 100, 50, false],
    ]);
    expect(r.more).toEqual({ orders: 2, sessions: 10, passed: 0 });
    expect(ordersFor({ ...ROW, steps: [] }, w).top.every((o) => !o.expected)).toBe(true);
    expect(ordersFor(ROW, w).top.find((o) => o.sessions === 6)!.steps).toEqual([]);
  });

  it("sums orders across weeks", () => {
    const a = week({ sessions: 3, orders: { ocr: [3, 1] } });
    const b = week({ sessions: 2, orders: { ocr: [2, 2] } });
    expect(sumRow([a, b], { from: 0, to: 1 }, 2)!.orders).toEqual({ ocr: [5, 3] });
  });
});

describe("labels", () => {
  it("shows a code with its stored reason", () => {
    expect(reasonLabel("1:4002")).toMatch(/^Call failed \(code 4002: .+\)$/);
    expect(reasonLabel("1:99999")).toBe("Call failed (code 99999)");
    expect(reasonLabel("2")).toBe("Call failed, no code");
    expect(reasonLabel("3")).toBe("Liveness returned no result");
    expect(reasonLabel("4:face_match")).toBe("Check did not pass (face match)");
    expect(reasonLabel("5")).toBe("Document check did not finish");
    expect(reasonLabel("6:ocr_back")).toBe("Next step never started (OCR back side)");
    expect(reasonLabel("7a")).toBe("No reason in data");
  });
  it("formats shares", () => {
    expect(pct(0.004)).toBe("<1%");
    expect(pct(0.4266, 1)).toBe("42.7%");
  });
  it("calls a snapshot old after 14 days", () => {
    expect(isStale("2026-11-29", "2026-12-13")).toBe(false);
    expect(isStale("2026-11-29", "2026-12-14")).toBe(true);
  });
});

import { medianRange, parseTab, serviceStats, weeklyTrend } from "@/lib/journey/report";

describe("full report", () => {
  it("gives the median step time as the bin that holds it", () => {
    expect(medianRange({ "0": 1, "5": 3, "8": 1 })).toBe("5 s to 8 s");
    expect(medianRange({ "1200": 2 })).toBe("20 min or more");
    expect(medianRange({})).toBeNull();
  });
  it("lists services in step order, then the others", () => {
    const w = week({ svc: { otp: { sessions: 5, retried: 0 }, liveness_detection: { sessions: 8, retried: 2 }, ocr: { sessions: 10, retried: 1 } } });
    expect(serviceStats(ROW, w).map((x) => x.svc)).toEqual(["ocr", "liveness_detection", "otp"]);
    expect(serviceStats(ROW, w)[1].retriedShare).toBe(0.25);
  });
  it("builds one point per snapshot week", () => {
    const e = env([week({ sessions: 10, passed: 5 }), null]);
    expect(weeklyTrend(e, ROW, ["2026-11-02", "2026-11-09"]).map((p) => p.passedShare)).toEqual([0.5, null]);
  });
  it("falls back to the first tab", () => {
    expect(parseTab("nope")).toBe("steps");
    expect(parseTab("back")).toBe("back");
  });
});
