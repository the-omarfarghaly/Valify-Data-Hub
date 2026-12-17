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

/**
 * Stage (non-production) account names per production client key. BigQuery has no shared ID, so
 * these were matched by name (stage suffixes such as "__12345" and "_UAT" removed) and reviewed one
 * by one on 2026-12-17 (decision S-01). Unconfirmed matches are left out. Add a line when a client
 * opens a new stage account.
 */
const STAGE_ACCOUNTS: Record<string, string[]> = {
  abk: ["ABK"],
  abcbank: ["Bank ABC"],
  "alkan-cf": ["Alkan Finance__23062"],
  aman: ["Aman__28479"],
  amazon_live_bundle: ["amazon__56492", "test_amazon__22212"],
  amtaar_live_bundle: ["Amtaar"],
  amwal: ["Amwal for microfinance"],
  axalife: [
    "AXA LIFE INSURANCE COMPANY__25292", "AXA LIFE INSURANCE__84677", "AXA Life insurance__36160", "AXA Life__35498",
    "AXA Life__84894", "AXA Life__88284", "AXA life insurance__14331", "Axa Life Bancassurance __89269",
    "Axa Life Insurance__38313", "Axa Life Trial", "Axa Life__27366", "Axa life insurance company__72019",
  ],
  bankfab: ["FAB"],
  bupains: ["BUPA Egypt Insurance __62950", "BUPA__37425", "BUPA__81790", "Bupa__19812", "Bupa__53919", "Bupa__72378", "Bupa__85630", "Bupa__91335"],
  "caritas-micro": ["Caritas Egypt__82720", "Caritas_UAT__93004"],
  cartona: ["Cartona_UAT__63411"],
  chubblifeins: ["Chubb__44483", "Chubb__88755", "chubb"],
  "dahab masr": ["Dahab Masr__97796"],
  fedis_live_bundle: ["FEDIS__95448"],
  "finbi-micro": ["finbimf__73426"],
  geidea: ["Geidea2024"],
  "givers app live bundle": ["Givers__11455", "Givers__58524", "Givers__62993", "Givers__86484"],
  goldady: ["Goldady"],
  ibag: ["IBAG__56732"],
  ignot_live_bundle: ["IGNOT__48649"],
  khazna: ["Khazna", "Khazna CF__62530", "Khazna_UAT__81239"],
  klivvr: ["Klivvr (Dot)"],
  lucky: ["Lucky"],
  "mnzl live bundle": ["MNZL__75457"],
  menthum: ["Menthum__94321"],
  midbank: ["Midbank2"],
  "mogo-cf": ["mogo_UAT__67282"],
  nawy: ["Nawy"],
  "nawy now live bundle": ["Nawy Now__12940"],
  "nawy partners": ["Nawy Partners__52799"],
  nesba_live_bundle: ["Nesba__95298"],
  "new mirage": ["Mirage__22068"],
  palm_live_bundle: ["Palm__24488"],
  paymob_v1: ["Paymob"],
  paymob_v2: ["Paymob"], // owner: the stage account serves both; V1 and V2 stay separate clients
  premiumcard: ["Premium_Card_UAT__55990"],
  rabbit_live_bundle: ["Rabbit Mobility__58377", "Rabbit Mobility__92087"],
  rhodaa: ["Rhodaa"],
  sabika_live_bundle: ["sabika__91376"],
  "safe live bundle": ["investinsafe__88624"], // owner confirmed
  shari_live_bundle: ["shari__40757"],
  sylndr: ["sylnder_UAT__32838"], // owner confirmed (spelling differs)
  thndr: ["Thndr_UAT_Bundle"],
  wilzy: ["act finance Wilzy__94769"],
};

/** The stage account names linked to a production client (by client key). */
export function stageAccountsFor(key: string): string[] {
  return STAGE_ACCOUNTS[key] ?? [];
}
