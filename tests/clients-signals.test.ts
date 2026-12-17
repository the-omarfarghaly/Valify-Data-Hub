import { describe, expect, it } from "vitest";
import { evaluate, goneSilent, qualityDrop, SIGNALS, statusReason, volumeDrop, type ClientFacts, type Signal } from "@/lib/clients/signals";

// Selected range: the last 30 days, 16 Nov to 15 Dec 2026.
const base: ClientFacts = {
  previous: { calls: 20_000, successful: 19_000 },
  current: { calls: 19_400, successful: 18_430 },
  lastActiveDay: "2026-12-15",
  rangeEnd: "2026-12-15",
  days: 30,
};
const facts = (over: Partial<ClientFacts>): ClientFacts => ({ ...base, ...over });

describe("signals", () => {
  it("a steady client has no signal and is Healthy", () => {
    // 95.0% to 95.0%, volume down 3%.
    expect(evaluate(base)).toEqual({ status: "healthy", signals: [] });
  });

  it("volume down 26% is Declining, with the change stated in full", () => {
    const r = evaluate(facts({ current: { calls: 14_800, successful: 14_060 } }));
    expect(r.status).toBe("declining");
    expect(r.signals).toEqual([
      { id: "volumeDrop", label: "Volume dropped", severity: "watch", sentence: "Volume dropped 26% compared with the previous 30 days" },
    ]);
  });

  it("volume down exactly 25% is Declining, and exactly 50% is At risk", () => {
    expect(evaluate(facts({ current: { calls: 15_000, successful: 14_250 } })).status).toBe("declining");
    expect(evaluate(facts({ current: { calls: 10_000, successful: 9_500 } })).status).toBe("at_risk");
    expect(evaluate(facts({ current: { calls: 15_001, successful: 14_251 } })).status).toBe("healthy");
  });

  it("success rate down 4 points is At risk, with both rates in the sentence", () => {
    const r = evaluate(facts({ previous: { calls: 12_000, successful: 11_040 }, current: { calls: 11_500, successful: 10_120 } }));
    expect(r.status).toBe("at_risk");
    expect(qualityDrop(facts({ previous: { calls: 12_000, successful: 11_040 }, current: { calls: 11_500, successful: 10_120 } }))?.sentence).toBe(
      "Success rate dropped from 92% to 88% compared with the previous 30 days",
    );
  });

  it("success rate down 1.99 points is not a drop; 2.00 points is", () => {
    // 95.00% to 93.01% and 95.00% to 93.00%
    expect(qualityDrop(facts({ current: { calls: 10_000, successful: 9_301 } }))).toBeNull();
    expect(qualityDrop(facts({ current: { calls: 10_000, successful: 9_300 } }))?.id).toBe("qualityDrop");
  });

  it("does not judge the success rate on fewer than 100 calls in the selected range", () => {
    expect(qualityDrop(facts({ current: { calls: 40, successful: 20 } }))).toBeNull();
  });

  it("no traffic for 9 days after being active is At risk", () => {
    const s = goneSilent(facts({ lastActiveDay: "2026-12-06" }));
    expect(s).toEqual({ id: "goneSilent", label: "No traffic", severity: "risk", sentence: "No traffic for 9 days" });
    expect(goneSilent(facts({ lastActiveDay: "2026-12-08" }))?.sentence).toBe("No traffic for 7 days");
    expect(goneSilent(facts({ lastActiveDay: "2026-12-09" }))).toBeNull();
  });

  it("a client that stopped completely shows the silence first, then the volume drop", () => {
    const r = evaluate(facts({ current: { calls: 0, successful: 0 }, lastActiveDay: "2026-11-15" }));
    expect(r.status).toBe("at_risk");
    expect(r.signals.map((s) => s.id)).toEqual(["goneSilent", "volumeDrop"]);
    expect(r.signals[0].sentence).toBe("No traffic for 30 days");
    expect(r.signals[1].sentence).toBe("Volume dropped 100% compared with the previous 30 days");
  });

  it("a client with no calls in the previous period is New, never flagged", () => {
    const r = evaluate(facts({ previous: { calls: 0, successful: 0 }, current: { calls: 900, successful: 300 }, lastActiveDay: "2026-12-01" }));
    expect(r).toEqual({ status: "new", signals: [] });
  });

  it("a client with fewer than 100 calls before is Not enough data, never flagged", () => {
    const r = evaluate(facts({ previous: { calls: 99, successful: 99 }, current: { calls: 3, successful: 1 }, lastActiveDay: "2026-11-20" }));
    expect(r).toEqual({ status: "not_enough_data", signals: [] });
    expect(evaluate(facts({ previous: { calls: 100, successful: 100 }, current: { calls: 30, successful: 30 } })).status).toBe("at_risk");
  });

  it("names the period of a custom range, and of a one-day range", () => {
    expect(volumeDrop(facts({ days: 12, current: { calls: 12_400, successful: 11_780 } }))?.sentence).toBe(
      "Volume dropped 38% compared with the previous 12 days",
    );
    expect(volumeDrop(facts({ days: 1, current: { calls: 12_400, successful: 11_780 } }))?.sentence).toBe(
      "Volume dropped 38% compared with the previous day",
    );
  });

  it("takes new signals from the list, with no other change", () => {
    const always: Signal = { id: "test", label: "Test", severity: "watch", sentence: "Test sentence" };
    expect(evaluate(base, [...SIGNALS, () => always])).toEqual({ status: "declining", signals: [always] });
  });
});

describe("status reason", () => {
  it("uses the strongest signal's sentence, and plain sentences for the other statuses", () => {
    const silent = evaluate(facts({ current: { calls: 0, successful: 0 }, lastActiveDay: "2026-11-15" }));
    expect(statusReason(silent.status, silent.signals, 30)).toBe("No traffic for 30 days");
    expect(statusReason("healthy", [], 30)).toBe("No drop in volume or success rate, and traffic in the last 7 days.");
    expect(statusReason("new", [], 12)).toBe("No calls in the previous 12 days, so there is nothing to compare.");
    expect(statusReason("not_enough_data", [], 1)).toBe("Fewer than 100 calls in the previous day, too few to compare.");
  });
});

describe("signals for one service (Client Profile)", () => {
  const svc = (over: Partial<ClientFacts>) => facts({ subject: "ocr", ...over });
  it("names the service in every sentence, with the same thresholds", () => {
    expect(volumeDrop(svc({ current: { calls: 11_800, successful: 11_210 } }))?.sentence).toBe(
      "Volume for ocr dropped 41% compared with the previous 30 days",
    );
    expect(qualityDrop(svc({ previous: { calls: 9_000, successful: 8_460 }, current: { calls: 9_200, successful: 8_004 } }))?.sentence).toBe(
      "Success rate for ocr dropped from 94% to 87% compared with the previous 30 days",
    );
  });

  it('calls a service with no traffic "Service stopped"', () => {
    const s = goneSilent(svc({ lastActiveDay: "2026-12-06" }));
    expect(s).toEqual({ id: "goneSilent", label: "Service stopped", severity: "risk", sentence: "No traffic for ocr in the last 9 days" });
  });
});

describe("churned", () => {
  it("a client with no calls for 60 days or more is Churned, whatever its earlier volume", () => {
    const r = evaluate(facts({ previous: { calls: 40, successful: 40 }, current: { calls: 0, successful: 0 }, lastActiveDay: "2026-10-14" }));
    expect(r.status).toBe("churned");
    expect(r.signals[0].sentence).toBe("No traffic for 62 days");
  });

  it("59 days without calls is still At risk, not Churned", () => {
    expect(evaluate(facts({ current: { calls: 0, successful: 0 }, lastActiveDay: "2026-10-17" })).status).toBe("at_risk");
  });
});
