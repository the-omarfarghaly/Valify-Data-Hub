/**
 * Status thresholds for Service Performance.
 *
 * NOT SET YET. No value here may be guessed: each one must come from the project owner
 * (see CONTEXT.md, "Rules"). While a value is null, the UI shows "No threshold set"
 * instead of a status.
 *
 * Volume and success rate are judged separately (decision 2026-11-29), each against the
 * service's own previous equal-length range.
 *
 * Meaning of each value:
 * - successRateDropPts: drop in success rate, in percentage points, vs the previous range.
 *     change <= green  -> healthy
 *     change >= red    -> degrading
 *     in between       -> watch
 * - volumeChangePct: absolute change in calls, in percent, vs the previous range.
 *     Same green / red logic. A drop and a spike are both shown, with direction in text.
 */

export interface Threshold {
  /** At or below this, the service is healthy. */
  green: number | null;
  /** At or above this, the service is degrading. */
  red: number | null;
}

export const thresholds = {
  successRateDropPts: { green: null, red: null } satisfies Threshold,
  volumeChangePct: { green: null, red: null } satisfies Threshold,
} as const;

export type ThresholdKey = keyof typeof thresholds;
