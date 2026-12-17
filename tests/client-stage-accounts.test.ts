import { describe, expect, it } from "vitest";
import { clientKey, stageAccountsFor } from "@/lib/clients/client-accounts";

// Production clients linked to their stage accounts by name (no shared ID in BigQuery), 2026-12-17.
describe("stage accounts", () => {
  it("links a production client to its stage accounts", () => {
    expect(stageAccountsFor(clientKey("BankFAB").key)).toEqual(["FAB"]);
    expect(stageAccountsFor(clientKey("Khazna").key)).toEqual(["Khazna", "Khazna CF__62530", "Khazna_UAT__81239"]);
  });

  it("links through an account-name hand-over", () => {
    expect(stageAccountsFor(clientKey("klivvr-CF").key)).toEqual(["Klivvr (Dot)"]);
    expect(stageAccountsFor(clientKey("Lucky_live_bundle").key)).toEqual(["Lucky"]);
  });

  it("links each Nawy account to its own stage account only", () => {
    expect(stageAccountsFor(clientKey("Nawy").key)).toEqual(["Nawy"]);
    expect(stageAccountsFor(clientKey("Nawy Partners").key)).toEqual(["Nawy Partners__52799"]);
  });

  it("applies the owner's answers (2026-12-17)", () => {
    expect(stageAccountsFor(clientKey("Paymob_V1").key)).toEqual(["Paymob"]);
    expect(stageAccountsFor(clientKey("Paymob_V2").key)).toEqual(["Paymob"]);
    expect(stageAccountsFor(clientKey("Sylndr").key)).toEqual(["sylnder_UAT__32838"]);
    expect(stageAccountsFor(clientKey("Safe live bundle").key)).toEqual(["investinsafe__88624"]);
    expect(stageAccountsFor(clientKey("RayaCorp-CF").key)).toEqual([]);
  });

  it("returns nothing for a client with no confirmed stage account", () => {
    expect(stageAccountsFor(clientKey("Dahab Masr").key)).toEqual(["Dahab Masr__97796"]);
    expect(stageAccountsFor(clientKey("Uber").key)).toEqual([]);
  });
});
