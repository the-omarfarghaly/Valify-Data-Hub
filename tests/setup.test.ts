import { describe, expect, it } from "vitest";
import { addDays, previousRange } from "@/lib/dates";

// Smoke test for the test runner itself, on an existing pure helper.
describe("test runner", () => {
  it("resolves the @ alias and runs existing pure helpers", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(previousRange({ start: "2026-11-02", end: "2026-11-29" })).toEqual({ start: "2026-10-05", end: "2026-11-01" });
  });
});
