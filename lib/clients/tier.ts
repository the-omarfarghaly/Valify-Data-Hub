/**
 * Importance tiers. Today the measure is each client's call volume over the last 90 complete days;
 * pass contract value instead when it is available; nothing else changes.
 *
 * Clients are ranked by the measure, highest first. A client is A while the clients ranked above it
 * hold less than 80% of the total, B while they hold less than 95%, otherwise C (and C with no volume).
 */
import { clientsConfig } from "./clients.config";

export type Tier = "A" | "B" | "C";

/** Shown in the UI. Tier letters are never shown. */
export const IMPORTANCE_LABEL: Record<Tier, string> = { A: "High", B: "Medium", C: "Low" };

export const TIER_ORDER: Record<Tier, number> = { A: 0, B: 1, C: 2 };

export function assignTiers(measure: Map<string, number>, cutoffs = clientsConfig.tierCutoffs): Map<string, Tier> {
  const total = [...measure.values()].reduce((a, b) => a + b, 0);
  const ranked = [...measure.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const tiers = new Map<string, Tier>();
  let before = 0;
  for (const [id, value] of ranked) {
    const share = total > 0 ? before / total : 1;
    tiers.set(id, value <= 0 ? "C" : share < cutoffs.A ? "A" : share < cutoffs.B ? "B" : "C");
    before += value;
  }
  return tiers;
}
