/**
 * Clients Portfolio thresholds: the only place these numbers live. Values from the page prompt
 * (2026-12-16). The Definitions page and every sentence on the page read them from here.
 */
export const clientsConfig = {
  /** Volume down this many percent or more (and less than volumeDropRisk): "Declining". */
  volumeDropWatch: 25,
  /** Volume down this many percent or more: "At risk". */
  volumeDropRisk: 50,
  /** Success rate down this many percentage points or more: "At risk". */
  qualityDropPts: 2,
  /** No traffic for this many days or more, after being active: "At risk". */
  silentDays: 7,
  /**
   * Churned: no calls for this many days or more. Market practice is 28 to 30 days (Zapier, Amplitude);
   * Valify data (2024 to 2026) shows about half of clients quiet for 30 days come back, against about
   * a third at 60 days, so 60 (decision U-01).
   */
  churnDays: 60,
  /** Churned clients are listed when their last call is at most this many days before the range end. */
  churnLookbackDays: 365,
  /** A client needs at least this many calls in the previous period to be judged. */
  minPrevVolume: 100,
  /** The summary line names the volume share of this many largest clients ("Top 5 clients"). */
  topShareCount: 5,
  /** Client Profile: a peer sentence needs at least this many other clients using the service. */
  peerMinClients: 3,
  /** Client Profile: attention cards shown at most (one per service signal). */
  maxServiceCards: 3,
  /** Client Profile chart: ranges longer than this many days show weekly points. */
  dailyChartMaxDays: 90,
  /** Client Profile chart: days per point when points are weekly. */
  weeklyStepDays: 7,
  /** Attention cards shown at most. */
  maxAttentionCards: 5,
  /** Services named in a table row before "+N more". */
  visibleServices: 3,
  /** Rows per table page. */
  pageSize: 25,
  /** Importance: share of total volume over the last `tierDays` complete days. */
  tierDays: 90,
  /** Clients making up the top 80% of volume: High. The next 15%: Medium. The rest: Low. */
  tierCutoffs: { A: 0.8, B: 0.95 },
} as const;
