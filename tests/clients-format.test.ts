import { describe, expect, it } from "vitest";
import { formatAgo, formatChange, formatCount, formatPercent, formatShare } from "@/lib/clients/format";

describe("Clients number formats", () => {
  it("writes counts with thousands separators", () => {
    expect(formatCount(48210)).toBe("48,210");
    expect(formatCount(1730594)).toBe("1,730,594");
    expect(formatCount(0)).toBe("0");
  });

  it("writes percentages without decimals, unless under 10", () => {
    expect(formatPercent(38.4)).toBe("38%");
    expect(formatPercent(92.5)).toBe("93%");
    expect(formatPercent(4.13)).toBe("4.1%");
    expect(formatPercent(9.96)).toBe("10%");
    expect(formatPercent(0)).toBe("0%");
  });

  it("writes a change with its sign", () => {
    expect(formatChange(6)).toBe("+6%");
    expect(formatChange(6.2)).toBe("+6.2%");
    expect(formatChange(23.7)).toBe("+24%");
    expect(formatChange(-38.4)).toBe("-38%");
    expect(formatChange(4.1)).toBe("+4.1%");
    expect(formatChange(-0.04)).toBe("0%");
    expect(formatChange(0)).toBe("0%");
  });
});

describe("share format", () => {
  it("never shows a share above zero as 0%", () => {
    expect(formatShare(41.2)).toBe("41%");
    expect(formatShare(0.0004)).toBe("Under 0.1%");
    expect(formatShare(0)).toBe("0%");
  });
});

describe("time ago", () => {
  const now = new Date("2026-12-16T22:00:00Z");
  it("says how long ago, in plain words", () => {
    expect(formatAgo("2026-12-16T21:59:30Z", now)).toBe("less than a minute ago");
    expect(formatAgo("2026-12-16T21:59:00Z", now)).toBe("1 minute ago");
    expect(formatAgo("2026-12-16T20:00:00Z", now)).toBe("2 hours ago");
    expect(formatAgo("2026-12-15T21:00:00Z", now)).toBe("1 day ago");
    expect(formatAgo("2026-10-14T09:00:00Z", now)).toBe("63 days ago");
  });
});
