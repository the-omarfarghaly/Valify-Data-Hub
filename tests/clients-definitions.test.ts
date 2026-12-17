import { describe, expect, it } from "vitest";
import { clientsConfig } from "@/lib/clients/clients.config";
import { CLIENTS_DEFINITIONS, statusRuleText } from "@/lib/clients/definitions";
import { STATUS_LABEL } from "@/lib/clients/signals";

const text = CLIENTS_DEFINITIONS.flatMap((g) => g.items.map((i) => `${i.term} ${i.text}`)).join(" ");

describe("Clients definitions", () => {
  it("defines every status, every signal, importance and the date comparison", () => {
    const terms = CLIENTS_DEFINITIONS.flatMap((g) => g.items.map((i) => i.term));
    for (const label of Object.values(STATUS_LABEL)) expect(terms).toContain(label);
    expect(terms).toEqual(expect.arrayContaining(["Volume dropped", "Success rate dropped", "No traffic", "Importance", "Date comparison"]));
  });

  it("defines the Client Profile rules: other clients, service stopped, weekly points, sides", () => {
    const terms = CLIENTS_DEFINITIONS.flatMap((g) => g.items.map((i) => i.term));
    expect(terms).toEqual(expect.arrayContaining(["Other clients", "Service stopped", "Weekly points", "Our side and User side"]));
    expect(text).toContain(`at least ${clientsConfig.peerMinClients} other clients`);
    expect(text).toContain(`longer than ${clientsConfig.dailyChartMaxDays} days`);
  });

  it("explains every status in one text for the Status column note, with the config numbers", () => {
    const t = statusRuleText();
    for (const label of Object.values(STATUS_LABEL)) expect(t).toContain(label);
    expect(t).toContain(`${clientsConfig.churnDays} days`);
  });

  it("takes every threshold from the config", () => {
    expect(text).toContain(`${clientsConfig.volumeDropWatch}%`);
    expect(text).toContain(`${clientsConfig.volumeDropRisk}%`);
    expect(text).toContain(`${clientsConfig.qualityDropPts} percentage points`);
    expect(text).toContain(`${clientsConfig.silentDays} days`);
    expect(text).toContain(`${clientsConfig.minPrevVolume} calls`);
    expect(text).toContain(`${clientsConfig.tierCutoffs.A * 100}%`);
  });

  it("uses plain words: no abbreviations, no long dashes, no tier letters", () => {
    for (const banned of [/\bpts\b/i, /\bvol\b/i, /\bprev\b/i, /\btxns?\b/i, /\bQoQ\b/, /\bTier [ABC]\b/, /—/, /–/]) {
      expect(text).not.toMatch(banned);
    }
  });
});
