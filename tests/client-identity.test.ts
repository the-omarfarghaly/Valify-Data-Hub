import { describe, expect, it } from "vitest";
import { resolveClient } from "@/lib/clients/identity";
import type { PortfolioClient } from "@/lib/clients/portfolio";

const listed = [{ id: "klivvr", name: "Klivvr", accounts: ["Klivvr", "klivvr-CF"], mainAccount: "klivvr-CF" }] as PortfolioClient[];
// From the lifetime query (all time, production, 2026-12-16).
const LIFETIME = [
  { account: "Klivvr", first_at: "2023-03-01T00:31:13Z", last_at: "2026-11-10T12:28:34Z" },
  { account: "klivvr-CF", first_at: "2026-11-10T12:28:51Z", last_at: "2026-12-16T21:27:18Z" },
  { account: "Khazna", first_at: "2023-01-17T12:20:41Z", last_at: "2026-10-14T09:27:11Z" },
  { account: "Banque Du Caire", first_at: "2019-12-30T10:01:32Z", last_at: "2020-01-16T12:15:17Z" },
];

describe("resolveClient", () => {
  it("finds a listed client with its accounts and lifetime first and last call", () => {
    expect(resolveClient("klivvr", listed, LIFETIME)).toEqual({
      id: "klivvr", name: "Klivvr", accounts: ["Klivvr", "klivvr-CF"], mainAccount: "klivvr-CF",
      firstAt: "2023-03-01T00:31:13Z", lastAt: "2026-12-16T21:27:18Z",
    });
  });

  it("uses Level 1's main account for a listed client", () => {
    const withMain = [{ ...listed[0], mainAccount: "Klivvr" }];
    expect(resolveClient("klivvr", withMain, LIFETIME)?.mainAccount).toBe("Klivvr");
  });

  it("finds a client with no calls in the selected or previous period from the lifetime list", () => {
    expect(resolveClient("banque-du-caire", listed, LIFETIME)).toMatchObject({ name: "Banque Du Caire", lastAt: "2020-01-16T12:15:17Z" });
    expect(resolveClient("khazna", listed, LIFETIME)?.accounts).toEqual(["Khazna"]);
  });

  it("returns nothing for an unknown or malformed ID", () => {
    expect(resolveClient("no-such-client", listed, LIFETIME)).toBeNull();
    expect(resolveClient("%E0%A4%A", listed, LIFETIME)).toBeNull();
  });
});
