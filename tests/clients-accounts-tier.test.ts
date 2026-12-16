import { describe, expect, it } from "vitest";
import { clientKey, slugify } from "@/lib/clients/client-accounts";
import { assignTiers, IMPORTANCE_LABEL } from "@/lib/clients/tier";

describe("account names to clients", () => {
  it("joins the confirmed account-name hand-overs into one client", () => {
    // BigQuery 2026-12-16: Klivvr stopped and klivvr-CF started on 2026-11-10, same services.
    expect(clientKey("klivvr-CF")).toEqual({ key: "klivvr", name: "Klivvr" });
    expect(clientKey("Klivvr")).toEqual({ key: "klivvr", name: "Klivvr" });
    expect(clientKey("RayaCorp-CF")).toEqual({ key: "raya", name: "Raya" });
    expect(clientKey("Wilzy_live_bundle")).toEqual({ key: "wilzy", name: "Wilzy" });
    expect(clientKey("Lucky-CF")).toEqual(clientKey("Lucky_live_bundle"));
    expect(clientKey("premium_card_live_bundle")).toEqual({ key: "premiumcard", name: "premiumcard" });
  });

  it("joins names that differ only in case or spaces, and keeps other names as stored", () => {
    expect(clientKey("menthum").key).toBe(clientKey("Menthum").key);
    expect(clientKey("  Nawy Partners ")).toEqual({ key: "nawy partners", name: "Nawy Partners" });
    // Running in parallel with other services: not the same client (decision C-02).
    expect(clientKey("Nawy Partners").key).not.toBe(clientKey("Nawy").key);
  });

  it("makes readable link IDs, and never an empty one", () => {
    expect(slugify("nawy partners")).toBe("nawy-partners");
    expect(slugify("wilzy")).toBe("wilzy");
    expect(slugify("بنك مصر")).toBe(encodeURIComponent("بنك-مصر"));
    expect(slugify("---")).toBe("client");
  });
});

describe("importance from 90-day volume share", () => {
  it("gives High to the clients making up the top 80% of volume, Medium to the next 15%, Low to the rest", () => {
    const tiers = assignTiers(
      new Map([
        ["klivvr", 1_730_594],
        ["thndr", 412_000],
        ["raya", 165_052],
        ["nawy", 142_162],
        ["menthum", 68_994],
        ["wilzy", 48_770],
        ["nawy partners", 28_560],
        ["valify", 13_780],
        ["small", 2_088],
      ]),
    );
    // Total 2,612,000. Shares before each client: 0%, 66.3%, 82.0%, 88.4%, 93.8%, 96.4%, 98.3%, 99.4%, 99.9%.
    expect(tiers.get("klivvr")).toBe("A");
    expect(tiers.get("thndr")).toBe("A");
    expect(tiers.get("raya")).toBe("B");
    expect(tiers.get("nawy")).toBe("B");
    expect(tiers.get("menthum")).toBe("B");
    expect(tiers.get("wilzy")).toBe("C");
    expect(tiers.get("small")).toBe("C");
  });

  it("puts a client with no volume in the window in Low, and handles an empty window", () => {
    const tiers = assignTiers(new Map([["big", 500], ["idle", 0]]));
    expect(tiers.get("big")).toBe("A");
    expect(tiers.get("idle")).toBe("C");
    expect(assignTiers(new Map([["idle", 0]])).get("idle")).toBe("C");
  });

  it("never shows tier letters: High, Medium, Low", () => {
    expect(IMPORTANCE_LABEL).toEqual({ A: "High", B: "Medium", C: "Low" });
  });
});
