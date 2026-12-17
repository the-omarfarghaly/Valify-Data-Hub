import { describe, expect, it } from "vitest";
import type { PortfolioClient } from "@/lib/clients/portfolio";
import { applyView, nextSort, paginate, parseView, viewToSearch } from "@/lib/clients/view";

const client = (id: string, name: string, tier: "A" | "B" | "C", volume: number, status: PortfolioClient["status"] = "healthy", accounts = [name]): PortfolioClient => ({
  id, name, accounts, mainAccount: accounts[0], tier, tierVolume: volume * 3, totalVolume: volume, previousVolume: volume, volumeChangePct: 0, successRate: 95,
  status, signals: [], services: [], lastActiveAt: null, integrationType: "api", rank: 0,
});

const CLIENTS = [
  client("klivvr", "Klivvr", "A", 545_564, "healthy", ["Klivvr", "klivvr-CF"]),
  client("thndr", "thndr", "A", 256_444, "at_risk"),
  client("nawy", "Nawy", "B", 8_288, "declining"),
  client("nawy-partners", "Nawy Partners", "C", 286),
  client("aman", "Aman", "C", 35, "at_risk"),
  client("gone", "Gone Bank", "C", 0, "churned"),
  client("testing", "Stage Bank", "C", 0, "stage_only"),
];
CLIENTS[0].services = [{ name: "ocr", volume: 1, sharePct: 50 }, { name: "otp", volume: 1, sharePct: 50 }];
CLIENTS[1].services = [{ name: "cso_validation", volume: 1, sharePct: 100 }];
CLIENTS[2].services = [{ name: "otp", volume: 1, sharePct: 100 }];

describe("client list view", () => {
  it("defaults to all clients, sorted by volume, highest first", () => {
    const v = parseView(new URLSearchParams());
    expect(v).toEqual({ q: "", importance: "all", show: "all", services: [], sort: "volume", dir: "desc" });
    expect(applyView(CLIENTS, v).map((c) => c.id)).toEqual(["klivvr", "thndr", "nawy", "nawy-partners", "aman", "gone", "testing"]);
  });

  it("searches names, IDs and account names, ignoring case", () => {
    const find = (q: string) => applyView(CLIENTS, { ...parseView(new URLSearchParams()), q }).map((c) => c.id);
    expect(find("nawy")).toEqual(["nawy", "nawy-partners"]);
    expect(find("KLIVVR-cf")).toEqual(["klivvr"]);
    expect(find("nawy-partners")).toEqual(["nawy-partners"]);
    expect(find("  thn ")).toEqual(["thndr"]);
    expect(find("zzz")).toEqual([]);
  });

  it("filters by importance, to flagged or churned clients, and by service", () => {
    expect(applyView(CLIENTS, parseView(new URLSearchParams("show=churned"))).map((c) => c.id)).toEqual(["gone"]);
    expect(applyView(CLIENTS, parseView(new URLSearchParams("show=stage"))).map((c) => c.id)).toEqual(["testing"]);
    expect(applyView(CLIENTS, parseView(new URLSearchParams("services=otp"))).map((c) => c.id)).toEqual(["klivvr", "nawy"]);
    expect(applyView(CLIENTS, parseView(new URLSearchParams("services=otp,cso_validation"))).map((c) => c.id)).toEqual(["klivvr", "thndr", "nawy"]);
    expect(applyView(CLIENTS, parseView(new URLSearchParams("importance=low"))).map((c) => c.id)).toEqual(["nawy-partners", "aman", "gone", "testing"]);
    expect(applyView(CLIENTS, parseView(new URLSearchParams("show=flagged"))).map((c) => c.id)).toEqual(["thndr", "nawy", "aman", "gone", "testing"]);
  });

  it("sorts by client A to Z, and by importance High first, then reverses on the second click", () => {
    const byName = parseView(new URLSearchParams("sort=client&dir=asc"));
    expect(applyView(CLIENTS, byName).map((c) => c.name)).toEqual(["Aman", "Gone Bank", "Klivvr", "Nawy", "Nawy Partners", "Stage Bank", "thndr"]);
    expect(nextSort(byName, "client")).toEqual({ sort: "client", dir: "desc" });
    const byImportance = parseView(new URLSearchParams("sort=importance&dir=asc"));
    expect(applyView(CLIENTS, byImportance).map((c) => c.id)).toEqual(["klivvr", "thndr", "nawy", "nawy-partners", "aman", "gone", "testing"]);
    expect(nextSort(parseView(new URLSearchParams()), "importance")).toEqual({ sort: "importance", dir: "asc" });
    expect(nextSort(parseView(new URLSearchParams()), "volume")).toEqual({ sort: "volume", dir: "asc" });
  });

  it("ignores unknown values and keeps links short", () => {
    expect(parseView(new URLSearchParams("importance=urgent&sort=rate&dir=up"))).toEqual(parseView(new URLSearchParams()));
    const base = new URLSearchParams("env=stage&range=90d&q=old");
    expect(viewToSearch({ q: "nawy", importance: "high", show: "flagged", services: ["ocr", "otp"], sort: "volume", dir: "desc" }, base)).toBe(
      "env=stage&range=90d&q=nawy&importance=high&show=flagged&services=ocr%2Cotp",
    );
    expect(viewToSearch(parseView(new URLSearchParams()), base)).toBe("env=stage&range=90d");
  });

  it("pages 25 rows at a time and keeps the page in range", () => {
    const many = Array.from({ length: 62 }, (_, i) => client(`c${i}`, `Client ${i}`, "C", 1000 - i));
    expect(paginate(many, 1, 25)).toMatchObject({ page: 1, pages: 3 });
    expect(paginate(many, 3, 25).rows).toHaveLength(12);
    expect(paginate(many, 9, 25).page).toBe(3);
    expect(paginate([], 1, 25)).toMatchObject({ page: 1, pages: 1, rows: [] });
  });
});
