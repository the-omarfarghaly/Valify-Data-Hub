import { describe, expect, it } from "vitest";
import { formatChange, formatCount, formatPercent, formatShare } from "@/lib/clients/format";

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
