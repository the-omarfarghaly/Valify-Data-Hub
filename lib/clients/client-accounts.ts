/**
 * Account names (public_transaction.organization_name) to clients. There is no organization ID in
 * the data, so a client is its account name, compared in lower case without outer spaces.
 *
 * HANDOVERS lists account names confirmed in BigQuery (2026-12-16) as one client that moved to a
 * new account name: the old name stopped the day the new one started, with the same or
 * overlapping services. Decision C-02 in docs/clients-portfolio/DECISIONS.md. Add a line here
 * when another client changes its account name.
 */
const HANDOVERS: { name: string; accounts: string[] }[] = [
  { name: "Klivvr", accounts: ["Klivvr", "klivvr-CF"] }, // 2026-11-10
  { name: "Raya", accounts: ["Raya", "RayaCorp-CF"] }, // 2026-11-18
  { name: "Menthum", accounts: ["Menthum", "menthum"] }, // 2026-09-08
  { name: "Wilzy", accounts: ["Wilzy_live_bundle", "wilzy"] }, // 2026-10-24 to 25
  { name: "Lucky", accounts: ["Lucky_live_bundle", "Lucky-CF"] }, // 2026-12-01
  { name: "premiumcard", accounts: ["premium_card_live_bundle", "premiumcard"] }, // 2026-10-19 to 21
];

const norm = (s: string) => s.trim().toLowerCase();

const BY_ACCOUNT = new Map(
  HANDOVERS.flatMap((h) => h.accounts.map((a) => [norm(a), { key: norm(h.name), name: h.name }] as const)),
);

const HANDOVER_NAME = new Map(HANDOVERS.map((h) => [norm(h.name), h.name]));

/** The client an account name belongs to. `name` is the stored name, trimmed, unless a hand-over names it. */
export function clientKey(account: string): { key: string; name: string } {
  const key = norm(account);
  return BY_ACCOUNT.get(key) ?? { key, name: HANDOVER_NAME.get(key) ?? account.trim() };
}

/** Link ID for a client key: "nawy partners" -> "nawy-partners". Never empty. */
export function slugify(key: string): string {
  const slug = key
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return encodeURIComponent(slug || "client");
}

/** True when the client key belongs to a confirmed hand-over, so its name comes from HANDOVERS. */
export function isHandoverKey(key: string): boolean {
  return HANDOVER_NAME.has(key);
}
