import { describe, expect, it } from "vitest";
import { classifyFailure } from "@/config/error-categories";
import type { FailureBase, FailureSignature } from "@/lib/data/failures-types";
import { buildServiceProfile } from "@/lib/clients/profile";

// Selected range: the last 30 days, 16 Nov to 15 Dec 2026; previous: 17 Oct to 15 Nov.
const RANGE = { range: { start: "2026-11-16", end: "2026-12-15" }, days: 30 };
const PREV_DAY = "2026-11-01";

const sig = (o: Partial<FailureSignature>): FailureSignature => ({
  failed: true, hasText: true, code: null, failureCode: null, iscoreError: null, mlCode: null, mlValue: null, ...o,
});
const OK = 0, USER = 1, OURS = 2;
const SIGNATURES = [
  { ...sig({}), failed: false, hasText: null },
  sig({ code: "4201" }), // user capture or input
  sig({ code: "5009", mlCode: "700" }), // Valify platform
];

type Row = [day: string, service: string, client: string, sig: number, n: number];

function base(rows: Row[], range = RANGE.range): FailureBase {
  const idx = (list: string[], v: string) => (list.includes(v) ? list.indexOf(v) : list.push(v) - 1);
  const days: string[] = [], services: string[] = [], clients: string[] = [];
  return {
    environment: "production",
    current: range,
    previous: { start: "2026-10-17", end: "2026-11-15" },
    days, services, clients,
    signatures: SIGNATURES,
    rows: rows.map(([d, s, c, g, n]) => [idx(days, d), idx(services, s), idx(clients, c), g, n]),
    queriedAt: "2026-12-16T10:00:00Z",
  };
}

/** Calls with successes and failures on one day, for one client and service. */
const calls = (day: string, service: string, client: string, ok: number, user = 0, ours = 0): Row[] =>
  [[day, service, client, OK, ok] as Row, [day, service, client, USER, user] as Row, [day, service, client, OURS, ours] as Row].filter((r) => r[4] > 0);

const peers = (curOk: number): Row[] =>
  ["thndr", "Aman", "ADIB"].flatMap((p) => [...calls(PREV_DAY, "ocr", p, 930, 70), ...calls("2026-12-01", "ocr", p, curOk, 1000 - curOk)]);

const KLIVVR = new Set(["Klivvr", "klivvr-CF"]);
const klivvr = (peerRows: Row[]): Row[] => [
  // ocr: 94% before, 87% now (700 user-side and 496 our-side failures).
  ...calls(PREV_DAY, "ocr", "Klivvr", 8_460, 540),
  ...calls("2026-11-20", "ocr", "klivvr-CF", 4_000, 300, 300),
  ...calls("2026-12-10", "ocr", "klivvr-CF", 4_004, 400, 196),
  // liveness_detection: last call on 6 Dec, so no traffic for 9 days.
  ...calls(PREV_DAY, "liveness_detection", "Klivvr", 1_900, 100),
  ...calls("2026-12-06", "liveness_detection", "klivvr-CF", 1_850, 100),
  // otp: volume down 41%, success steady.
  ...calls(PREV_DAY, "otp", "Klivvr", 4_950, 50),
  ...calls("2026-12-12", "otp", "klivvr-CF", 2_920, 30),
  // email_otp: new this period.
  ...calls("2026-12-14", "email_otp", "klivvr-CF", 300),
  ...peerRows,
];

describe("buildServiceProfile", () => {
  const p = buildServiceProfile(base(klivvr(peers(930))), KLIVVR, RANGE);
  const svc = Object.fromEntries(p.services.map((s) => [s.name, s]));

  it("sums the client across its account names, for the selected range only", () => {
    expect(p.transactions).toBe(14_400);
    expect(p.successRate).toBeCloseTo(90.79, 2);
    expect(p.services.map((s) => s.name)).toEqual(["ocr", "otp", "liveness_detection", "email_otp"]);
  });

  it("gives each service its volume, change, success rates and status", () => {
    expect(svc.ocr).toMatchObject({ volume: 9_200, previousVolume: 9_000, status: "at_risk" });
    expect(svc.ocr.successRate).toBeCloseTo(87, 2);
    expect(svc.ocr.previousSuccessRate).toBeCloseTo(94, 2);
    expect(svc.otp.volumeChangePct).toBeCloseTo(-41, 2);
    expect(svc.otp.status).toBe("declining");
    expect(svc.liveness_detection.status).toBe("at_risk");
    expect(svc.email_otp).toMatchObject({ status: "new", volumeChangePct: null, previousSuccessRate: null });
  });

  it("names the main failure reason with its share and side, using the Failures page's classification", () => {
    const reason4201 = classifyFailure({ service: "ocr", code: "4201", hasErrorText: true, failureCode: null, providerMarker: null, mlCode: null }).reason;
    expect(svc.ocr.topFailureReason).toBe(reason4201);
    expect(svc.ocr.topFailureShare).toBeCloseTo((700 / 1_196) * 100, 2);
    expect(svc.ocr.side).toBe("user");
    expect(svc.email_otp.topFailureReason).toBeNull();
  });

  it("orders up to 3 signals by severity, then by the service's earlier volume", () => {
    expect(p.signals.map((s) => [s.service, s.id])).toEqual([
      ["ocr", "qualityDrop"],
      ["liveness_detection", "goneSilent"],
      ["otp", "volumeDrop"],
    ]);
    expect(p.signals[1].sentence).toBe("No traffic for liveness_detection in the last 9 days");
  });

  it("adds what other clients saw: stayed", () => {
    expect(p.signals[0].peerSentence).toBe("Other clients using ocr stayed at 93%.");
    expect(p.signals[1].peerSentence).toBeNull();
  });

  it("adds what other clients saw: also dropped", () => {
    const q = buildServiceProfile(base(klivvr(peers(850))), KLIVVR, RANGE);
    expect(q.signals[0].peerSentence).toBe("Other clients using ocr also dropped, to 85%.");
  });

  it("counts other clients as clients, not account names", () => {
    // Two other clients, one of them with two account names: still fewer than 3.
    const rows = ["thndr", "Raya", "RayaCorp-CF"].flatMap((a) => [...calls(PREV_DAY, "ocr", a, 930, 70), ...calls("2026-12-01", "ocr", a, 930, 70)]);
    expect(buildServiceProfile(base(klivvr(rows)), KLIVVR, RANGE).signals[0].peerSentence).toBeNull();
  });

  it("leaves legacy rows out of a failure reason's share", () => {
    const legacy = SIGNATURES.length;
    const b = base(calls("2026-12-01", "ocr", "Aws", 900, 60));
    b.signatures = [...SIGNATURES, sig({ code: null, hasText: true })]; // text but no code: excluded
    b.rows.push([b.rows[0][0], b.rows[0][1], b.rows[0][2], legacy, 40]);
    const s = buildServiceProfile(b, new Set(["Aws"]), RANGE).services[0];
    expect(s.topFailureShare).toBe(100);
  });

  it("says nothing about other clients when fewer than 3 use the service", () => {
    const twoPeers = peers(930).filter((r) => r[2] !== "ADIB");
    expect(buildServiceProfile(base(klivvr(twoPeers)), KLIVVR, RANGE).signals[0].peerSentence).toBeNull();
  });

  it("draws one point per day for 90 days or less, summing to the range total", () => {
    expect(p.chart.granularity).toBe("day");
    expect(p.chart.points).toHaveLength(30);
    expect(p.chart.points.reduce((a, x) => a + x.value, 0)).toBe(14_400);
    expect(p.chart.points.find((x) => x.start === "2026-12-06")?.value).toBe(1_950);
  });

  it("switches to weekly points over 90 days", () => {
    const long = { start: "2026-09-16", end: "2026-12-15" };
    const w = buildServiceProfile(base(klivvr([]), long), KLIVVR, { range: long, days: 91 });
    expect(w.chart.granularity).toBe("week");
    expect(w.chart.points).toHaveLength(13);
    expect(w.chart.points[0]).toMatchObject({ start: "2026-09-16", end: "2026-09-22" });
    expect(w.chart.points.reduce((a, x) => a + x.value, 0)).toBe(w.transactions);
  });

  it("marks every service New for a client with no earlier calls, with no signals", () => {
    const fresh = buildServiceProfile(base(calls("2026-12-10", "ocr", "Fresh Bank", 600, 40)), new Set(["Fresh Bank"]), RANGE);
    expect(fresh.services.map((s) => s.status)).toEqual(["new"]);
    expect(fresh.signals).toEqual([]);
  });

  it("reports no transactions for a client with calls only before the range", () => {
    const quiet = buildServiceProfile(base(calls(PREV_DAY, "ocr", "Khazna", 5_000)), new Set(["Khazna"]), RANGE);
    expect(quiet.transactions).toBe(0);
    expect(quiet.successRate).toBeNull();
  });
});
