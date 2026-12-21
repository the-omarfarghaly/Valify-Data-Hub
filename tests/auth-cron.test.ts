import { describe, expect, it } from "vitest";
import { isCronRequest } from "@/lib/auth/cron";

describe("cron secret", () => {
  it("accepts only the exact bearer secret", () => {
    expect(isCronRequest("Bearer abc123", "abc123")).toBe(true);
    expect(isCronRequest("Bearer abc124", "abc123")).toBe(false);
    expect(isCronRequest("abc123", "abc123")).toBe(false);
    expect(isCronRequest(null, "abc123")).toBe(false);
  });

  it("refuses everything when no secret is set", () => {
    expect(isCronRequest("Bearer ", undefined)).toBe(false);
    expect(isCronRequest("Bearer undefined", undefined)).toBe(false);
  });
});
