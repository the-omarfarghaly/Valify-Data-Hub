/**
 * Browser-side view of the client list: search, importance filter, flagged or churned only, services,
 * sort. All kept in the URL (?q=&importance=&show=flagged|churned&services=a,b&sort=&dir=) next to the
 * server filters, so views can be shared.
 */
import { isFlagged, type PortfolioClient } from "./portfolio";
import { TIER_ORDER, type Tier } from "./tier";

export const IMPORTANCE_FILTERS = [
  { id: "all", label: "All" },
  { id: "high", label: "High" },
  { id: "medium", label: "Medium" },
  { id: "low", label: "Low" },
] as const;

export type ImportanceFilter = (typeof IMPORTANCE_FILTERS)[number]["id"];

const TIER_OF: Partial<Record<ImportanceFilter, Tier>> = { high: "A", medium: "B", low: "C" };
export type SortKey = "client" | "importance" | "volume";
export type SortDir = "asc" | "desc";

export interface ViewState {
  q: string;
  importance: ImportanceFilter;
  /** All clients, only those needing attention, only churned ones, or only stage-only ones. */
  show: "all" | "flagged" | "churned" | "stage";
  /** Service names (stored); a client shows when it used any of them in the range. Empty: all. */
  services: string[];
  sort: SortKey;
  dir: SortDir;
}

/** First click on a heading: Client A to Z, Importance High first, Volume highest first. */
const FIRST_DIR: Record<SortKey, SortDir> = { client: "asc", importance: "asc", volume: "desc" };
const DEFAULT: ViewState = { q: "", importance: "all", show: "all", services: [], sort: "volume", dir: "desc" };
const VIEW_KEYS = ["q", "importance", "show", "services", "sort", "dir"];

export function parseView(p: URLSearchParams): ViewState {
  const importance = IMPORTANCE_FILTERS.find((f) => f.id === p.get("importance"))?.id ?? DEFAULT.importance;
  const sort = (["client", "importance", "volume"] as const).find((k) => k === p.get("sort")) ?? DEFAULT.sort;
  const dirP = p.get("dir");
  const dir: SortDir = dirP === "asc" || dirP === "desc" ? dirP : FIRST_DIR[sort];
  const showP = p.get("show");
  const show = showP === "flagged" || showP === "churned" || showP === "stage" ? showP : "all";
  const services = (p.get("services") ?? "").split(",").map((x) => x.trim()).filter((x) => x && x.length <= 80).slice(0, 30);
  return { q: (p.get("q") ?? "").slice(0, 100), importance, show, services, sort, dir };
}

/** The current query string with the view written in, defaults left out. Without "?". */
export function viewToSearch(v: ViewState, current: URLSearchParams): string {
  const q = new URLSearchParams(current);
  for (const k of VIEW_KEYS) q.delete(k);
  if (v.q) q.set("q", v.q);
  if (v.importance !== "all") q.set("importance", v.importance);
  if (v.show !== "all") q.set("show", v.show);
  if (v.services.length) q.set("services", v.services.join(","));
  if (v.sort !== DEFAULT.sort || v.dir !== DEFAULT.dir) {
    q.set("sort", v.sort);
    q.set("dir", v.dir);
  }
  return q.toString();
}

export function nextSort(v: ViewState, key: SortKey): Pick<ViewState, "sort" | "dir"> {
  if (v.sort !== key) return { sort: key, dir: FIRST_DIR[key] };
  return { sort: key, dir: v.dir === "asc" ? "desc" : "asc" };
}

/** Name, link ID or any account name contains the query, ignoring case and outer spaces. */
function matchesQuery(c: PortfolioClient, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [c.name, c.id, ...c.accounts].some((s) => s.toLowerCase().includes(q));
}

export function applyView(clients: PortfolioClient[], v: ViewState): PortfolioClient[] {
  const tier = TIER_OF[v.importance];
  const sign = v.dir === "asc" ? 1 : -1;
  const byVolume = (a: PortfolioClient, b: PortfolioClient) => b.totalVolume - a.totalVolume || a.name.localeCompare(b.name);
  const compare: Record<SortKey, (a: PortfolioClient, b: PortfolioClient) => number> = {
    client: (a, b) => sign * a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
    importance: (a, b) => sign * (TIER_ORDER[a.tier] - TIER_ORDER[b.tier]) || byVolume(a, b),
    volume: (a, b) => sign * (a.totalVolume - b.totalVolume) || a.name.localeCompare(b.name),
  };
  return clients
    .filter(
      (c) =>
        matchesQuery(c, v.q) &&
        (!tier || c.tier === tier) &&
        (v.show === "all" || (v.show === "flagged" ? isFlagged(c) : c.status === (v.show === "churned" ? "churned" : "stage_only"))) &&
        (v.services.length === 0 || c.services.some((s) => v.services.includes(s.name))),
    )
    .sort(compare[v.sort]);
}

export function paginate<T>(rows: T[], page: number, size: number): { rows: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const p = Math.min(Math.max(1, page), pages);
  return { rows: rows.slice((p - 1) * size, p * size), page: p, pages };
}
