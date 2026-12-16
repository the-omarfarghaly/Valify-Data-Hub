import { describe, expect, it } from "vitest";
import { cairoDate, todayCairo } from "@/lib/dates";

describe("cairoDate", () => {
  it("is the calendar day in Cairo for a UTC time", () => {
    expect(cairoDate("2026-10-14T23:30:00Z")).toBe("2026-10-15");
    expect(cairoDate("2026-10-14T09:27:11Z")).toBe("2026-10-14");
  });
});

describe("todayCairo", () => {
  const now = new Date("2026-12-16T23:30:00Z"); // 01:30 on 17 Dec in Cairo
  it("is the Cairo date, unless PP_TODAY pins it outside production builds (verify skill)", () => {
    expect(todayCairo(now, {})).toBe("2026-12-17");
    expect(todayCairo(now, { PP_TODAY: "2026-12-16", NODE_ENV: "development" })).toBe("2026-12-16");
    expect(todayCairo(now, { PP_TODAY: "2026-12-16", NODE_ENV: "production" })).toBe("2026-12-17");
    expect(todayCairo(now, { PP_TODAY: "yesterday", NODE_ENV: "development" })).toBe("2026-12-17");
  });
});
