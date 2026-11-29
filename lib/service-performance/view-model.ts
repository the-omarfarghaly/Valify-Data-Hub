/**
 * Turns raw Service Performance data into what the page shows: status per service,
 * sort order, and summary counts. Pure functions, no I/O.
 */
import { thresholds as defaultThresholds, type Thresholds } from "@/config/thresholds";
import type { ServicePerformanceRow } from "@/lib/data/service-performance-types";

export type Status = "red" | "steady" | "green" | "none";
export type NoneReason = "no-earlier-data" | "too-few-calls";
export type VolumeFlag = "drop" | "rise";

export interface ViewRow {
  service: string;
  calls: number;
  prevCalls: number;
  /** Success rate in percent (0 to 100). */
  rate: number;
  /** Previous success rate in percent, null when there were no earlier calls. */
  prevRate: number | null;
  /** Success rate change in percentage points, null when there were no earlier calls. */
  deltaPts: number | null;
  status: Status;
  noneReason: NoneReason | null;
  /** Call volume change in percent, null when there were no earlier calls. */
  volumePct: number | null;
  volumeFlag: VolumeFlag | null;
}

export interface ViewModel {
  rows: ViewRow[];
  counts: Record<Status, number>;
  total: number;
  /** True when no service has any earlier calls, so nothing can be compared. */
  noCompare: boolean;
}

const ORDER: Record<Status, number> = { red: 0, steady: 1, green: 2, none: 3 };

export function buildViewModel(input: ServicePerformanceRow[], t: Thresholds = defaultThresholds): ViewModel {
  const rows: ViewRow[] = input
    // The design: "Services with no calls in this period are not shown."
    .filter((r) => r.current.calls > 0)
    .map((r) => {
      const rate = (r.current.successRate ?? 0) * 100;
      const hasPrev = r.previous.calls > 0 && r.previous.successRate !== null;
      const prevRate = hasPrev ? r.previous.successRate! * 100 : null;
      const deltaPts = prevRate === null ? null : rate - prevRate;
      const volumePct = hasPrev ? ((r.current.calls - r.previous.calls) / r.previous.calls) * 100 : null;

      let status: Status;
      let noneReason: NoneReason | null = null;
      if (!hasPrev || deltaPts === null) {
        status = "none";
        noneReason = "no-earlier-data";
      } else if (r.current.calls < t.minCallsToCompare || r.previous.calls < t.minCallsToCompare) {
        status = "none";
        noneReason = "too-few-calls";
      } else {
        // Compare on the value shown (2 decimals), so "-2.00" and the status always agree.
        const shown = Math.round(deltaPts * 100) / 100;
        status = shown <= -t.successRatePts.red ? "red" : shown >= t.successRatePts.green ? "green" : "steady";
      }

      let volumeFlag: VolumeFlag | null = null;
      if (volumePct !== null && r.current.calls >= t.minCallsToCompare && r.previous.calls >= t.minCallsToCompare) {
        if (volumePct <= -t.volumeChangePct.drop) volumeFlag = "drop";
        else if (volumePct >= t.volumeChangePct.rise) volumeFlag = "rise";
      }

      return {
        service: r.service,
        calls: r.current.calls,
        prevCalls: r.previous.calls,
        rate,
        prevRate,
        deltaPts,
        status,
        noneReason,
        volumePct,
        volumeFlag,
      };
    });

  // Design order: Worse first (biggest drop first), then Stable, Better, Can't compare; busiest first within each.
  rows.sort((a, b) => {
    if (ORDER[a.status] !== ORDER[b.status]) return ORDER[a.status] - ORDER[b.status];
    if (a.status === "red") return (a.deltaPts ?? 0) - (b.deltaPts ?? 0);
    return b.calls - a.calls;
  });

  const counts: Record<Status, number> = { red: 0, steady: 0, green: 0, none: 0 };
  for (const r of rows) counts[r.status]++;

  return {
    rows,
    counts,
    total: rows.length,
    noCompare: rows.length > 0 && rows.every((r) => r.noneReason === "no-earlier-data"),
  };
}
