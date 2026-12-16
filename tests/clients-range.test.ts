import { describe, expect, it } from "vitest";
import { comparisonPhrase, failuresHref, parseClientsUrl, rangeToQuery, tierWindow } from "@/lib/clients/range";

const TODAY = "2026-12-16";

describe("Clients date range", () => {
  it("defaults to the last 30 complete Cairo days, compared with the 30 days before", () => {
    const f = parseClientsUrl({}, TODAY);
    expect(f.env).toBe("production");
    expect(f.preset).toBe("30d");
    expect(f.range).toEqual({ start: "2026-11-16", end: "2026-12-15" });
    expect(f.previous).toEqual({ start: "2026-10-17", end: "2026-11-15" });
    expect(f.days).toBe(30);
  });

  it("reads Last 90 days from ?range=90d", () => {
    const f = parseClientsUrl({ range: "90d" }, TODAY);
    expect(f.range).toEqual({ start: "2026-09-17", end: "2026-12-15" });
    expect(f.previous).toEqual({ start: "2026-06-19", end: "2026-09-16" });
  });

  it("takes a custom range of one day, compared with the day before", () => {
    const f = parseClientsUrl({ from: "2026-12-10", to: "2026-12-10" }, TODAY);
    expect(f.preset).toBe("custom");
    expect(f.previous).toEqual({ start: "2026-12-09", end: "2026-12-09" });
    expect(comparisonPhrase(f.days)).toBe("the previous day");
  });

  it("takes a custom range that crosses a month, with a previous period of the same length", () => {
    const f = parseClientsUrl({ from: "2026-11-25", to: "2026-12-06" }, TODAY);
    expect(f.days).toBe(12);
    expect(f.previous).toEqual({ start: "2026-11-13", end: "2026-11-24" });
    expect(comparisonPhrase(f.days)).toBe("the previous 12 days");
  });

  it("allows a custom range that ends today, but not in the future or backwards", () => {
    expect(parseClientsUrl({ from: "2026-12-01", to: TODAY }, TODAY).preset).toBe("custom");
    expect(parseClientsUrl({ from: "2026-12-01", to: "2026-12-17" }, TODAY).preset).toBe("30d");
    expect(parseClientsUrl({ from: "2026-12-05", to: "2026-12-01" }, TODAY).preset).toBe("30d");
    expect(parseClientsUrl({ from: "2026-02-30", to: "2026-03-02" }, TODAY).preset).toBe("30d");
  });

  it("reads the environment and falls back to production", () => {
    expect(parseClientsUrl({ env: "stage" }, TODAY).env).toBe("stage");
    expect(parseClientsUrl({ env: "sandbox" }, TODAY).env).toBe("production");
  });

  it("writes short links: defaults left out, custom dates kept", () => {
    expect(rangeToQuery({ env: "production", preset: "30d" })).toBe("");
    expect(rangeToQuery({ env: "stage", preset: "90d" })).toBe("env=stage&range=90d");
    expect(rangeToQuery({ env: "production", preset: "custom", range: { start: "2026-11-25", end: "2026-12-06" } })).toBe(
      "from=2026-11-25&to=2026-12-06",
    );
  });

  it("measures importance over the last 90 complete days, whatever range is selected", () => {
    expect(tierWindow(TODAY)).toEqual({ start: "2026-09-17", end: "2026-12-15" });
  });

  it("names the comparison period in words", () => {
    expect(comparisonPhrase(30)).toBe("the previous 30 days");
    expect(comparisonPhrase(90)).toBe("the previous 90 days");
  });

  it("can also filter Failures to one service (Client Profile)", () => {
    expect(failuresHref(parseClientsUrl({}, TODAY), "klivvr-CF", "ocr")).toBe("/failures?service=ocr&tab=clients&client=klivvr-CF");
  });
});


describe("link to the Failures page", () => {
  it("opens the By client tab for the account, with the same environment and dates", () => {
    expect(failuresHref(parseClientsUrl({}, TODAY), "klivvr-CF")).toBe("/failures?tab=clients&client=klivvr-CF");
    expect(failuresHref(parseClientsUrl({ env: "stage", range: "90d" }, TODAY), "Nawy Partners")).toBe(
      "/failures?env=stage&period=90&tab=clients&client=Nawy+Partners",
    );
    expect(failuresHref(parseClientsUrl({ from: "2026-11-25", to: "2026-12-06" }, TODAY), "thndr")).toBe(
      "/failures?period=custom&from=2026-11-25&to=2026-12-06&tab=clients&client=thndr",
    );
  });

  it("can also filter Failures to one service (Client Profile)", () => {
    expect(failuresHref(parseClientsUrl({}, TODAY), "klivvr-CF", "ocr")).toBe("/failures?service=ocr&tab=clients&client=klivvr-CF");
  });
});
