import { describe, expect, it } from "vitest";
import { buildSnapshot, fullWeeks, parseSig, reasonKey, type RawData, type SigRow } from "@/lib/journey/build";

const W1 = "2026-11-02";
const W2 = "2026-11-09";

function sig(p: Partial<SigRow> & { bundle: string; n: number }): SigRow {
  return {
    env: "production",
    week: W2,
    inSpec: true,
    state: "complete_success",
    started: true,
    platform: "",
    seq: "ocr>liveness",
    multi: "",
    anyBack: true,
    ocrOk: true,
    last: null,
    ...p,
  };
}

const emptyApp = { logs: [], screens: [], nocall: [], back: [], lexit: [], ocrstop: [] };
const opts = { firstMonday: W1, dataThrough: "2026-11-15", queriedAt: "2026-12-03T22:00:00Z", productBundles: new Set<string>() };

function raw(sigRows: SigRow[], extra: Partial<RawData> = {}): RawData {
  return {
    sig: sigRows,
    dur: [],
    clients: [
      { env: "production", bundle: "Bundle A", org: "Org A", n: 10 },
      { env: "production", bundle: "Bundle B", org: "Org B", n: 5 },
      { env: "production", bundle: "Dead", org: "Org B", n: 500 },
    ],
    stillOpen: { production: 3 },
    app: emptyApp,
    ...extra,
  };
}

describe("fullWeeks", () => {
  it("keeps only weeks that end on or before the last day", () => {
    expect(fullWeeks("2026-11-02", "2026-11-15")).toEqual(["2026-11-02", "2026-11-09"]);
    expect(fullWeeks("2026-11-02", "2026-11-14")).toEqual(["2026-11-02"]);
  });
});

describe("parseSig", () => {
  it("reads 26 fields and leaves last-call facts empty when there is no last call", () => {
    const f = ["production", "B", W1, "true", "complete_success", "true", "android", "ocr>liveness", "", "true", "true",
      "", "", "", "", "", "", "", "", "", "", "", "", "", "", "7"];
    const r = parseSig(f);
    expect(r.n).toBe(7);
    expect(r.last).toBeNull();
    expect(r.platform).toBe("android");
  });
  it("refuses a line with the wrong number of fields", () => {
    expect(() => parseSig(["a", "b"])).toThrow();
  });
});

describe("reasonKey", () => {
  it("encodes each class", () => {
    expect(reasonKey({ cls: 1, code: "4201" })).toBe("1:4201");
    expect(reasonKey({ cls: 4, check: "liveness" })).toBe("4:liveness");
    expect(reasonKey({ cls: 6, missing: "ocr_back" })).toBe("6:ocr_back");
    expect(reasonKey({ cls: 7, sub: "7a" })).toBe("7a");
    expect(reasonKey({ cls: 7 })).toBe("7");
    expect(reasonKey({ cls: 2 })).toBe("2");
  });
});

describe("buildSnapshot", () => {
  const failedLast = {
    svc: "liveness", ok: false, code: "4201", emptyLiveness: false, ls: "", sim: "", dv: "", im: "", hr: "",
    fdv: "", bdv: "", ex: "", otpv: "", side: "" as const,
  };
  const rows = [
    sig({ bundle: "Bundle A", n: 60 }),
    sig({ bundle: "Bundle A", n: 20, state: "ended_not_complete", seq: "ocr", last: { ...failedLast, svc: "ocr", ok: true, code: "", side: "front" }, anyBack: false }),
    sig({ bundle: "Bundle A", n: 10, state: "complete_failed", last: failedLast, multi: "liveness:0:0:0:2" }),
    sig({ bundle: "Bundle A", n: 10, state: "open", started: false, seq: "" }),
    sig({ bundle: "Bundle A", n: 5, week: W1 }),
    sig({ bundle: "Bundle B", n: 30, seq: "ocr" }),
    sig({ bundle: "Dead", n: 200, state: "ended_not_complete", seq: "x" }),
  ];
  const { snapshot, names } = buildSnapshot(raw(rows), opts);
  const prod = snapshot.env.production;
  const bundleKey = (name: string) => Object.entries(names.bundles).find(([, v]) => v === name)![0];
  const A = bundleKey("Bundle A");
  const B = bundleKey("Bundle B");

  it("masks names: keys only in the snapshot, real names only in the names object", () => {
    const text = JSON.stringify(snapshot);
    for (const real of ["Org A", "Org B", "Bundle A", "Bundle B", "Dead"]) expect(text).not.toContain(real);
    // Ranked by sessions in the definition weeks: Org B (Dead + Bundle B) before Org A.
    expect(names.clients.c01).toBe("Org B");
    expect(names.bundles.b01).toBe("Dead");
    expect(A).toBe("b02");
  });

  it("excludes a bundle that is never marked complete (D-02)", () => {
    expect(prod.excluded).toHaveLength(1);
    expect(prod.excluded[0].sessions).toEqual([0, 200]);
    expect(prod.rows.some((r) => r.bundleKey === prod.excluded[0].bundleKey)).toBe(false);
  });

  it("counts the four outcomes, steps reached and where sessions stopped", () => {
    const row = prod.rows.find((r) => r.bundleKey === A)!;
    expect(row.steps).toEqual(["ocr", "liveness"]);
    const w = snapshot.env.production.rowWeeks[row.id][1]!;
    expect(w.sessions).toBe(100);
    expect([w.notStarted, w.passed, w.failed, w.stopped]).toEqual([10, 60, 10, 20]);
    expect(w.reach).toEqual([90, 70]);
    expect(w.stopAt).toEqual([10, 20, 10]);
    expect(w.fullPath).toBe(70);
    expect(w.retried).toBe(10);
    expect(w.svc.liveness).toEqual({ sessions: 70, retried: 10 });
  });

  it("records end reasons by last service", () => {
    const row = prod.rows.find((r) => r.bundleKey === A)!;
    const w = prod.rowWeeks[row.id][1]!;
    expect(w.ends.liveness).toEqual({ "1:4201": 10 });
    expect(w.ends.ocr).toEqual({ "6:ocr_back": 20 });
  });

  it("keeps weeks aligned and leaves null for a week with no session", () => {
    expect(snapshot.weeks).toEqual([W1, W2]);
    const b = prod.rows.find((r) => r.bundleKey === B)!;
    expect(prod.rowWeeks[b.id][0]).toBeNull();
    expect(prod.stillOpen).toBe(3);
  });

  it("keeps one expected order for a bundle that D1 does not name", () => {
    const multi = [
      sig({ bundle: "Bundle A", n: 50, seq: "ocr>liveness" }),
      sig({ bundle: "Bundle A", n: 50, seq: "otp" }),
      sig({ bundle: "Bundle A", n: 7, started: false, seq: "", state: "open" }),
    ];
    const out = buildSnapshot(raw(multi), opts).snapshot.env.production;
    expect(out.rows.map((r) => [r.kind, r.steps.join(">")])).toEqual([["product", "ocr>liveness"]]);
    expect(out.rowWeeks[out.rows[0].id][1]!.sessions).toBe(107);
  });

  it("puts no-call sessions of a multi-product bundle in a separate row", () => {
    const multi = [
      sig({ bundle: "Bundle A", n: 50, seq: "ocr>liveness" }),
      sig({ bundle: "Bundle A", n: 50, seq: "otp" }),
      sig({ bundle: "Bundle A", n: 7, started: false, seq: "", state: "open" }),
    ];
    const out = buildSnapshot(raw(multi), { ...opts, productBundles: new Set(["Bundle A"]) }).snapshot.env.production;
    const kinds = out.rows.map((r) => r.kind).sort();
    expect(kinds).toEqual(["nocall", "product", "product"]);
    const nocall = out.rows.find((r) => r.kind === "nocall")!;
    expect(out.rowWeeks[nocall.id][1]!.notStarted).toBe(7);
  });
});
