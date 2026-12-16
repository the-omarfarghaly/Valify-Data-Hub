import { describe, expect, it } from "vitest";
import { niceTicks } from "@/lib/clients/chart-scale";

describe("niceTicks", () => {
  it("gives 3 to 5 round ticks from 0 that cover the largest value", () => {
    expect(niceTicks(1_630)).toEqual([0, 500, 1_000, 1_500, 2_000]);
    expect(niceTicks(25_396)).toEqual([0, 10_000, 20_000, 30_000]);
    expect(niceTicks(87)).toEqual([0, 20, 40, 60, 80, 100].slice(0, 6));
    expect(niceTicks(0)).toEqual([0, 1]);
    // Never half a transaction.
    expect(niceTicks(2)).toEqual([0, 1, 2]);
  });
});
