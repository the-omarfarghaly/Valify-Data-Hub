/**
 * Status thresholds for Service Performance.
 *
 * Every service is judged against its own previous period of the same length.
 * The values are deliberately loose (project owner, 2026-11-29: "not super strict"),
 * so the page flags real movement, not daily noise.
 *
 * Why these numbers (production, 22 to 28 Nov 2026 vs 15 to 21 Nov, see docs/bigquery-kb.md):
 * - Most services moved less than 2 points week on week; passport_ocr (-2.49) was the only drop past 2.
 * - Volume moved up to -37% (email_otp) on a normal week, so volume is only flagged past 50% down
 *   or 100% up.
 * - Small services swing a lot on few calls (stage has services with 1 to 6 calls), so a service
 *   needs at least 100 calls in both periods before it is judged.
 */

export const thresholds = {
  /** Success rate change, in percentage points. Drives the Status column. */
  successRatePts: {
    /** RED: down this many points or more -> "Worse". */
    red: 2,
    /** GREEN: up this many points or more -> "Better". Anything in between is "Stable". */
    green: 2,
  },
  /** Call volume change, in percent. Shown under Calls as a flag; does not change Status. */
  volumeChangePct: {
    /** Flag a drop of this many percent or more. */
    drop: 50,
    /** Flag a rise of this many percent or more. */
    rise: 100,
  },
  /** A service needs at least this many calls in both periods to get a status. */
  minCallsToCompare: 100,
} as const;

export type Thresholds = typeof thresholds;
