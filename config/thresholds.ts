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

/**
 * Failures page thresholds. PROPOSED starting values (prompt for the Failures page, 2026-11-30),
 * not decisions. The real distributions are in the Module 3 report; the Product Manager confirms.
 */
export const failureThresholds = {
  /** "Higher than other clients": client rate divided by overall rate. */
  higherThanOthers: {
    /** Ratio at or above this value. */
    minRatio: 2.0,
    /** And at least this many failures for that client and code in the period. */
    minCount: 30,
  },
  /** "Mostly one client": one client has at least this share (0 to 1) of a code's failures. */
  mostlyOneClient: {
    minShare: 0.8,
  },
  /**
   * "Many clients on the same day": on one day, at least `minClients` clients each have a count
   * for the code that is at least `riseFactor` times their daily average for that code in the
   * previous period, and at least `minDailyCount`.
   */
  manyClientsSameDay: {
    minClients: 3,
    riseFactor: 3,
    minDailyCount: 10,
  },
  /**
   * Worse / Better / No change for a code or category, judged on its rate (failures per
   * transaction in the services where it occurs), so a change in traffic alone does not count.
   */
  rateChange: {
    /** Rate up this many percent or more: "Worse". Down this many percent or more: "Better". */
    relativePct: 20,
    /** Fewer failures than this in both periods: "No change" is not judged ("Too few to compare"). */
    minCount: 30,
  },
} as const;

export type FailureThresholds = typeof failureThresholds;

/**
 * Journey page thresholds (decision D-04): the Service Performance logic, kept under separate keys
 * so the Journey page can be tuned on its own later (backlog B9).
 * Status compares the share of sessions that passed, in percentage points, current vs previous period.
 */
export const journeyThresholds = {
  /** Passed share change, in percentage points. */
  passedPts: {
    /** Down this many points or more: "Worse". */
    red: 2,
    /** Up this many points or more: "Better". In between: "Stable". */
    green: 2,
  },
  /** A row needs at least this many sessions in both periods to get a status. */
  minSessionsToCompare: 100,
  /** The snapshot is flagged as old after this many days (state "snapshot older than 14 days"). */
  staleSnapshotDays: 14,
} as const;

export type JourneyThresholds = typeof journeyThresholds;
