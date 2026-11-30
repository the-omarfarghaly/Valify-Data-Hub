/**
 * Failures page URL parameters, on top of the shared env / period / from / to filters.
 *
 *   &service=<service_name>   server filter (changes the numbers)
 *   &category=<CategoryId>    view filter (set in the browser)
 *   &tab=clients              "By client" tab (default "All clients")
 *   &code=<log key>           open detail panel, for example 4201 or 5015:REQUEST_CANCELLED
 *   &client=<client name>     client picked on the "By client" tab
 *
 * Invalid values fall back to the defaults. Defaults are left out of links.
 */
import { CATEGORIES, type CategoryId } from "@/config/error-categories";

export type FailuresTab = "all" | "clients";

export interface FailuresView {
  service: string;
  category: CategoryId | null;
  tab: FailuresTab;
  code: string | null;
  client: string | null;
}

/** Parameters the shared Filters component must keep when env or period changes. */
export const FAILURES_PARAMS = ["service", "category", "tab", "code", "client"] as const;

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const clean = (v: string | undefined, max = 200) => (v && v.length <= max ? v : undefined);

export function parseView(params: Params): FailuresView {
  const category = one(params.category);
  return {
    service: clean(one(params.service), 100) ?? "",
    category: CATEGORIES.some((c) => c.id === category) ? (category as CategoryId) : null,
    tab: one(params.tab) === "clients" ? "clients" : "all",
    code: clean(one(params.code), 100) ?? null,
    client: clean(one(params.client)) ?? null,
  };
}

/** Write the browser-side view state into the current URL without a server round trip. */
export function writeViewToUrl(v: Pick<FailuresView, "category" | "tab" | "code" | "client">): void {
  const url = new URL(window.location.href);
  const set = (k: string, val: string | null) => (val ? url.searchParams.set(k, val) : url.searchParams.delete(k));
  set("category", v.category);
  set("tab", v.tab === "clients" ? "clients" : null);
  set("code", v.code);
  set("client", v.client);
  window.history.replaceState(window.history.state, "", url);
}
