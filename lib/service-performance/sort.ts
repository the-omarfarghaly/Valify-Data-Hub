/**
 * Table sorting for Service Performance. Kept in the URL (?sort=&dir=) so a sorted view can be shared.
 * Rows that cannot be compared (no earlier data, too few calls) stay at the bottom in both directions,
 * because they have no value to rank on.
 */
import type { Status, ViewRow } from "./view-model";

export const SORT_KEYS = ["status", "service", "calls", "rate", "rateChange"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = "asc" | "desc";
export interface Sort {
  key: SortKey;
  dir: SortDir;
}

/** Default: Status, worst first (the design's order). */
export const DEFAULT_SORT: Sort = { key: "status", dir: "asc" };

/** Direction used on the first click of a column: whatever surfaces problems first. */
export const FIRST_DIR: Record<SortKey, SortDir> = {
  status: "asc", // worst first
  service: "asc", // A to Z
  calls: "desc", // busiest first
  rate: "asc", // lowest first
  rateChange: "asc", // biggest drop first
};

export const SORT_LABEL: Record<SortKey, string> = {
  status: "Status",
  service: "Service",
  calls: "Calls",
  rate: "Success rate",
  rateChange: "Success rate change",
};

/** Plain words for the current order, for screen readers and the table caption. */
export function describeSort({ key, dir }: Sort): string {
  const words: Record<SortKey, [string, string]> = {
    status: ["worst first", "best first"],
    service: ["A to Z", "Z to A"],
    calls: ["fewest first", "most first"],
    rate: ["lowest first", "highest first"],
    rateChange: ["biggest drop first", "biggest rise first"],
  };
  return `${SORT_LABEL[key]}, ${words[key][dir === "asc" ? 0 : 1]}`;
}

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseSort(params: Params): Sort {
  const key = one(params.sort);
  const dir = one(params.dir);
  if (!SORT_KEYS.includes(key as SortKey)) return DEFAULT_SORT;
  return { key: key as SortKey, dir: dir === "asc" || dir === "desc" ? dir : FIRST_DIR[key as SortKey] };
}

/** Query params for a sort; empty for the default so links stay short. */
export function sortToParams(sort: Sort): Record<string, string> {
  if (sort.key === DEFAULT_SORT.key && sort.dir === DEFAULT_SORT.dir) return {};
  return { sort: sort.key, dir: sort.dir };
}

const STATUS_RANK: Record<Status, number> = { red: 0, steady: 1, green: 2, none: 3 };

export function sortRows(rows: ViewRow[], { key, dir }: Sort): ViewRow[] {
  const sign = dir === "asc" ? 1 : -1;
  const byCallsThenName = (a: ViewRow, b: ViewRow) => b.calls - a.calls || a.service.localeCompare(b.service);

  return [...rows].sort((a, b) => {
    switch (key) {
      case "service":
        return sign * a.service.localeCompare(b.service);
      case "calls":
        return sign * (a.calls - b.calls) || a.service.localeCompare(b.service);
      case "rate":
        return sign * (a.rate - b.rate) || byCallsThenName(a, b);
      case "rateChange": {
        if (a.deltaPts === null || b.deltaPts === null) {
          if (a.deltaPts === b.deltaPts) return byCallsThenName(a, b);
          return a.deltaPts === null ? 1 : -1;
        }
        return sign * (a.deltaPts - b.deltaPts) || byCallsThenName(a, b);
      }
      case "status":
      default: {
        const na = a.status === "none";
        const nb = b.status === "none";
        if (na !== nb) return na ? 1 : -1;
        if (na && nb) return byCallsThenName(a, b);
        const rank = STATUS_RANK[a.status] - STATUS_RANK[b.status];
        if (rank !== 0) return sign * rank;
        // Inside a status: Worse by biggest drop, Better by biggest rise, Stable by volume.
        if (a.status === "red") return (a.deltaPts ?? 0) - (b.deltaPts ?? 0) || byCallsThenName(a, b);
        if (a.status === "green") return (b.deltaPts ?? 0) - (a.deltaPts ?? 0) || byCallsThenName(a, b);
        return byCallsThenName(a, b);
      }
    }
  });
}
