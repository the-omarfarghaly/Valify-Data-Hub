import { describe, expect, it } from "vitest";
import { attentionClients, buildPortfolio, findClient, type ClientRow } from "@/lib/clients/portfolio";

// Selected range: 16 Nov to 15 Dec 2026 (30 days). Importance window: 17 Sep to 15 Dec 2026.
const RANGE = { range: { start: "2026-11-16", end: "2026-12-15" }, days: 30 };

const row = (account: string, service: string, n: Partial<ClientRow>): ClientRow => ({
  account,
  service,
  calls_current: 0,
  ok_current: 0,
  calls_previous: 0,
  ok_previous: 0,
  calls_tier: 0,
  last_day: "2026-12-15",
  last_at: "2026-12-15T21:40:00Z",
  ...n,
});

const ROWS: ClientRow[] = [
  // Klivvr moved to the account name klivvr-CF on 2026-11-10: one client, not "silent" plus "new".
  row("Klivvr", "ocr", { calls_previous: 30_000, ok_previous: 28_500, calls_tier: 120_000, last_day: "2026-11-10", last_at: "2026-11-10T09:00:00Z" }),
  row("klivvr-CF", "ocr", { calls_current: 52_000, ok_current: 49_400, calls_previous: 20_000, ok_previous: 19_000, calls_tier: 80_000 }),
  row("klivvr-CF", "otp", { calls_current: 30_000, ok_current: 29_700, calls_previous: 26_000, ok_previous: 25_740, calls_tier: 60_000 }),
  row("klivvr-CF", "cso_validation", { calls_current: 9_000, ok_current: 8_550, calls_previous: 8_000, ok_previous: 7_600, calls_tier: 18_000 }),
  row("klivvr-CF", "ntra_validation", { calls_current: 6_000, ok_current: 5_940, calls_previous: 5_000, ok_previous: 4_950, calls_tier: 12_000 }),
  // Volume down 38%: Declining.
  row("Nawy", "ocr", { calls_current: 3_100, ok_current: 3_007, calls_previous: 5_000, ok_previous: 4_850, calls_tier: 13_000 }),
  // Last call on 6 Dec: no traffic for 9 days, At risk.
  row("Sahl", "ocr", { calls_current: 1_500, ok_current: 1_455, calls_previous: 2_000, ok_previous: 1_940, calls_tier: 5_000, last_day: "2026-12-06", last_at: "2026-12-06T12:00:00Z" }),
  // Started in this range: New.
  row("Fresh Bank", "liveness_detection", { calls_current: 700, ok_current: 600, calls_tier: 700 }),
  // Only in the importance window (calls in September): counts for importance, not listed.
  row("Old Client", "ocr", { calls_tier: 400, last_day: null, last_at: null }),
];

describe("buildPortfolio", () => {
  const p = buildPortfolio(ROWS, ["klivvr-CF"], RANGE);
  const byId = Object.fromEntries(p.clients.map((c) => [c.id, c]));

  it("lists clients with calls in the selected or previous range, largest first", () => {
    expect(p.clients.map((c) => c.id)).toEqual(["klivvr", "nawy", "sahl", "fresh-bank"]);
  });

  it("joins an account-name hand-over into one healthy client", () => {
    const k = byId.klivvr;
    expect(k.name).toBe("Klivvr");
    expect(k.accounts).toEqual(["Klivvr", "klivvr-CF"]);
    expect(k.mainAccount).toBe("klivvr-CF");
    expect(k.totalVolume).toBe(97_000);
    expect(k.previousVolume).toBe(89_000);
    expect(k.volumeChangePct).toBeCloseTo(8.99, 2);
    expect(k.successRate).toBeCloseTo(96.48, 2);
    expect(k.status).toBe("healthy");
    expect(k.lastActiveAt).toBe("2026-12-15T21:40:00Z");
    expect(k.integrationType).toBe("sdk");
  });

  it("ranks a client's services by volume in the range, with their share", () => {
    expect(byId.klivvr.services.map((s) => [s.name, s.volume, Math.round(s.sharePct)])).toEqual([
      ["ocr", 52_000, 54],
      ["otp", 30_000, 31],
      ["cso_validation", 9_000, 9],
      ["ntra_validation", 6_000, 6],
    ]);
  });

  it("gives importance from the 90-day window, including clients not listed", () => {
    // Window total 309,100: Klivvr 290,000 (94%) is High; Nawy starts at 93.8% (Medium); the rest start past 95% (Low).
    expect(byId.klivvr.tier).toBe("A");
    expect(byId.nawy.tier).toBe("B");
    expect(byId["fresh-bank"].tier).toBe("C");
  });

  it("applies the status rules per client", () => {
    expect(byId.nawy.status).toBe("declining");
    expect(byId.nawy.signals[0].sentence).toBe("Volume dropped 38% compared with the previous 30 days");
    expect(byId.sahl.status).toBe("at_risk");
    expect(byId.sahl.signals[0].sentence).toBe("No traffic for 9 days");
    expect(byId["fresh-bank"].status).toBe("new");
    expect(byId["fresh-bank"].volumeChangePct).toBeNull();
    expect(byId["fresh-bank"].integrationType).toBe("api");
  });

  it("keeps importance and SDK use for every client key, listed or not (Client Profile)", () => {
    expect(p.tiers).toMatchObject({ klivvr: "A", "old client": "C" });
    expect(p.sdkKeys).toEqual(["klivvr"]);
  });

  it("sums up the page: active clients, clients needing attention, top 5 share", () => {
    expect(p.summary).toEqual({ activeClients: 4, flaggedCount: 2, churnedCount: 0, stageOnlyCount: 0, top5VolumeShare: 100 });
  });

  it("puts important clients first on the cards, then the most severe", () => {
    expect(attentionClients(p.clients, 5).map((c) => c.id)).toEqual(["nawy", "sahl"]);
    const many = buildPortfolio(
      [
        row("Low Risk", "ocr", { calls_current: 100, ok_current: 100, calls_previous: 1_000, ok_previous: 1_000, calls_tier: 1_100 }),
        row("High Watch", "ocr", { calls_current: 70_000, ok_current: 70_000, calls_previous: 100_000, ok_previous: 100_000, calls_tier: 170_000 }),
        row("High Risk", "ocr", { calls_current: 40_000, ok_current: 40_000, calls_previous: 100_000, ok_previous: 100_000, calls_tier: 140_000 }),
      ],
      [],
      RANGE,
    );
    expect(attentionClients(many.clients, 5).map((c) => c.name)).toEqual(["High Risk", "High Watch", "Low Risk"]);
    expect(attentionClients(many.clients, 2)).toHaveLength(2);
  });

  it("returns an empty portfolio for a range with no activity", () => {
    const empty = buildPortfolio([row("Old Client", "ocr", { calls_tier: 400, last_day: null, last_at: null })], [], RANGE);
    expect(empty.clients).toEqual([]);
    expect(empty.summary).toEqual({ activeClients: 0, flaggedCount: 0, churnedCount: 0, stageOnlyCount: 0, top5VolumeShare: null });
  });

  it("keeps link IDs unique when two names make the same ID", () => {
    const twins = buildPortfolio(
      [row("A.B", "ocr", { calls_current: 200, ok_current: 200 }), row("A B", "ocr", { calls_current: 100, ok_current: 100 })],
      [],
      RANGE,
    );
    expect(twins.clients.map((c) => c.id)).toEqual(["a-b", "a-b-2"]);
  });
});

describe("review fixes", () => {
  it("keeps a hand-over's name whatever row comes first", () => {
    // "Lucky" as a stored account shares the key of the Lucky hand-over; it comes first here.
    const p = buildPortfolio(
      [row("Lucky", "ocr", { calls_current: 10, ok_current: 10 }), row("Lucky-CF", "ocr", { calls_current: 5_000, ok_current: 5_000 })],
      [],
      RANGE,
    );
    expect(p.clients.map((c) => c.name)).toEqual(["Lucky"]);
    const q = buildPortfolio([row("lucky", "ocr", { calls_current: 10, ok_current: 10 }), row("Lucky-CF", "ocr", { calls_current: 5_000, ok_current: 5_000 })], [], RANGE);
    expect(q.clients.map((c) => c.name)).toEqual(["Lucky"]);
  });

  it("finds a client by link ID, and returns nothing for a malformed ID instead of failing", () => {
    const p = buildPortfolio(ROWS, [], RANGE);
    expect(findClient(p.clients, "klivvr")?.name).toBe("Klivvr");
    expect(findClient(p.clients, "fresh%2Dbank")?.name).toBe("Fresh Bank");
    expect(findClient(p.clients, "%E0%A4%A")).toBeUndefined();
  });
});

describe("churned clients and rank", () => {
  // Lifetime first and last call (all time). Khazna stopped 62 days before the range end; Valu in 2022.
  const LIFE = [
    { account: "Khazna", first_at: "2023-01-17T12:20:41Z", last_at: "2026-10-14T09:27:11Z" },
    { account: "valu", first_at: "2020-02-08T20:31:12Z", last_at: "2022-04-20T04:41:38Z" },
    { account: "Klivvr", first_at: "2023-03-01T00:31:13Z", last_at: "2026-11-10T12:28:34Z" },
    { account: "klivvr-CF", first_at: "2026-11-10T12:28:51Z", last_at: "2026-12-15T21:40:00Z" },
  ];
  const p = buildPortfolio(ROWS, [], RANGE, LIFE);

  it("adds clients that stopped 60 to 365 days ago, as Churned and needing attention", () => {
    const khazna = p.clients.find((c) => c.name === "Khazna");
    expect(khazna).toMatchObject({ status: "churned", totalVolume: 0, volumeChangePct: null });
    expect(khazna?.signals[0].sentence).toBe("No traffic for 62 days");
    expect(p.clients.some((c) => c.name === "valu")).toBe(false);
    expect(p.summary).toMatchObject({ activeClients: 4, flaggedCount: 3, churnedCount: 1 });
  });

  it("does not call a client churned when it moved to a new account name", () => {
    expect(p.clients.find((c) => c.id === "klivvr")?.status).toBe("healthy");
  });

  it("ranks every client by volume in the range, 1 for the largest", () => {
    expect(p.clients.map((c) => [c.id, c.rank])).toEqual([
      ["klivvr", 1],
      ["nawy", 2],
      ["sahl", 3],
      ["fresh-bank", 4],
      ["khazna", 5],
    ]);
  });
});

describe("stage only: production stopped, stage still used", () => {
  const LIFE = [
    { account: "Khazna", first_at: "2023-01-17T12:20:41Z", last_at: "2026-10-14T09:27:11Z" },
    { account: "Midbank", first_at: "2022-09-27T22:38:42Z", last_at: "2026-10-14T09:29:32Z" },
  ];
  // Stage lifetime: Khazna's stage accounts were used until 8 Dec; Midbank's stage account stopped in 2025.
  const STAGE = [
    { account: "Khazna_UAT__81239", first_at: "2026-11-18T10:00:00Z", last_at: "2026-12-08T15:29:14Z" },
    { account: "Midbank2", first_at: "2025-01-05T10:00:00Z", last_at: "2025-08-26T10:00:00Z" },
  ];
  const p = buildPortfolio(ROWS, [], RANGE, LIFE, STAGE);
  const byName = Object.fromEntries(p.clients.map((c) => [c.name, c]));

  it("is not churned but needs monitoring when stage calls continue", () => {
    expect(byName.Khazna.status).toBe("stage_only");
    expect(byName.Khazna.signals[0]).toMatchObject({
      severity: "watch",
      sentence: "No production calls for 62 days; stage calls until 8 Dec 2026",
    });
  });

  it("stays churned when stage stopped too", () => {
    expect(byName.Midbank.status).toBe("churned");
  });

  it("counts stage-only clients under need attention, apart from churned", () => {
    expect(p.summary).toMatchObject({ flaggedCount: 4, churnedCount: 1, stageOnlyCount: 1 });
  });
});
