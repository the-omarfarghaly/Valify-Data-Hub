# Clients Portfolio: report

Built on 2026-12-16 on branch `feature/clients-portfolio`. Nothing merged or deployed.

## Requirements not met, or met differently

1. **"+N more" height animation.** The prompt asks for a 150 ms height and opacity transition. The motion skill bans animating height, so the row grows at once and the extra names fade in (150 ms, transform and opacity). Decision C-12.
2. **Card status dot.** Kept to name, dot and sentence as asked. To respect "never color alone", the dot's shape differs (filled for At risk, ring for Declining) and screen readers hear the status word. No visible status word on the card. Decision C-11.
3. **Journey link is not filtered to the client.** The Journey page has no client filter. The client page links to it plainly (Failures is filtered). Decision C-13.
4. **No-flags screenshot uses synthetic data.** Every real range I fetched had flagged clients. The screenshot uses made-up clients from a committed generator and is named `-synthetic`.
5. **Volume change hidden for "Not enough data" too**, not only for New. A client with 3 earlier calls showed "+480167%". Decision C-16.
6. **Service names are shown as stored** (for example `egy_nid_transliteration`). No confirmed plain names exist. Decision C-17, owner check.
7. **`/setup-ui-ux-skills` and `/ui-polish` were not run as commands.** The VectorLab skills were already available. The polish server failed to connect (network rule), so I applied the audit fixes directly in the existing style.
8. **One audit round with fixes.** The second check found nothing new to fix.

## Evidence

Screenshots in `docs/clients-portfolio/screenshots/`, real BigQuery numbers, client names masked as "Client 01":

| File | Proves |
|---|---|
| `clients-default.png` | Default view: summary line, 5 cards ranked by importance then severity, 25 rows sorted by volume, pages |
| `clients-90d.png` | Last 90 days: summary and cards follow the range ("previous 90 days", "No traffic for 62 days") |
| `clients-custom.png` | Custom 25 Nov to 6 Dec 2026: cards say "previous 12 days" |
| `clients-search.png` | "/" focuses search; typing filters the list at once |
| `clients-services-expanded.png` | "+N more" opened by keyboard, reads "Show less" |
| `clients-no-flags-synthetic.png` | "No client needs attention in this period." (synthetic data) |
| `client-page.png` | Client page: importance, SDK + API, volume, last transaction, account names, services ranked |
| `clients-mobile-375.png` | 375 px: no sideways page scroll, cards stacked, table scrolls in its box |
| `clients-dark.png` | Dark theme |

Verify skill run (`drive.ts all`): **39 checks passed, 0 failed**, plus the synthetic no-flags journey. They include axe-core WCAG 2.1 AA with no violations (light, dark, client page), no browser errors, row click, card click, Enter on a single match, and the status reason tooltip on focus.

Data checks: client totals equal Service Performance's totals exactly for 16 Nov to 15 Dec 2026 (calls 2,416,986, successes 2,233,907; previous 1,992,448 and 1,807,423). Every fixture matched BigQuery's own row count and totals.

## What was built

- **Pages:** `/clients`, `/clients/[clientId]` (Level 2 stub), `/definitions` (nav now shows Clients and Definitions).
- **Logic (`lib/clients/`):** `clients.config.ts` (every threshold), `range.ts` (URL, presets, custom range, comparison wording, Failures link), `signals.ts` (quality drop, volume drop, gone silent, status, reason sentence), `tier.ts` (importance, swappable measure), `client-accounts.ts` (account names to clients), `portfolio.ts` (per-client model, summary, card ranking), `view.ts` (search, filter, sort, pages), `format.ts`, `definitions.ts`, `sql.ts`.
- **Data:** `lib/data/clients.ts`, two cached read-only queries.
- **Components (`components/clients/`):** HeaderControls, DateRangeControl, ClientSearch, SummaryLine, RollingNumber, AttentionCards, ClientsTable, ServicesCell, StatusPill, ClientsView, ClientsSections, ClientsStates, ClientDetail, one CSS module. Largest file 180 lines.
- **Shared, small changes:** `PulseHeader` (optional lead and artwork, two nav items), amber status tokens, Check and Search icons, `periodStats` and `CAIRO_DAY_SQL` shared with Service Performance, one query-failure logger, `ENV_OPTIONS` exported.
- **Verification:** `PP_FIXTURE_DIR` fixture source and `PP_TODAY` pin (both off in production builds, tested), `scripts/fixture-sql.ts`, `scripts/fixture-save.ts`, `.claude/skills/verify-product-pulse/` (launch, doctor, drive, cleanup, 13 journeys, feature map). Short `CLAUDE.md`.
- **The aesthetic motion:** the three summary numbers roll into place like a mechanical counter (300 ms, 40 ms between digits), from the old number to the new one when the range changes. The real number stays as the text, so copying and screen readers get it plainly. Off with reduced motion.

## Data sources

`valifyanalytics.public_transaction` (`organization_name`, `service_name`, `status`, `time`, `environment`), and `public_sdkeventlog` joined to `public_bundlesession` (`bundle_session_id`, `created_at`, `organization_name`) for API or SDK. About 2.1 GB and 1.3 GB per uncached run. Details in `DATA.md`.

## Decisions and assumptions (full text in `DECISIONS.md`)

C-01 branch and base (no `main`; base is the default branch) · C-02 six confirmed account-name hand-overs merged into one client each; Nawy and Valify accounts kept separate (owner check) · C-03 link IDs are slugs · C-04 SDK + API means an SDK run in the last 90 days · C-05 list shows clients active in either period · C-06 success rate judged only with 100 calls in both periods · C-07 strongest signal is the one reason shown · C-08 importance and SDK use the last 90 days whatever the range · C-09 percent format rule over example · C-10 fixture source and today pin · C-11 card dot · C-12 no height animation · C-13 Journey link · C-14 header without lead and artwork · C-15 updated line under the table · C-16 no change for Not enough data · C-17 service names as stored · C-18 shared teal nav tab kept.

## Audit and review

**Fixed** (UX audit, my own screenshot review, verify runs and an independent diff review):
- Bugs found by the journeys: search dropped letters and did not filter (Next.js needs `null` state in `replaceState`); rolling digits leaked into the text; the page scrolled sideways at 375 px.
- Audit fixes: missing focus ring on table regions, date errors now checked on blur and cleared on edit, 44 px touch targets, neutral row hover, resting underline on client names, no wrapping names on phones.
- Diff review fixes: a hand-over's name depended on row order; a malformed client ID could fail the page; hardcoded "top 5", "90 days" and skeleton count moved to config; duplicated helpers replaced with shared ones; dead exports removed. Tests added for both bugs.
- A commit had left two files out (the `<Link>` change). Caught before the pull request and pushed.
- The first pushed version of `client-page.png` showed one real client name unmasked. Replaced with a masked one; the old image is still in branch history (no force push).

**Left open:**
- Owner checks: Nawy and Valify account grouping (C-02), service display names (C-17).
- Review items kept as they are: `ClientsError` is separate from Service Performance's `ErrorState` (the spec asks for a one-line message with "Retry"); `StatusPill` has its own tooltip because the pill itself is the trigger; `lib/clients/sql.ts` names the tables itself so scripts can import it without the server-only client; the verify scripts type Playwright loosely because Playwright is not a project dependency (same as the Journey script).
- Thresholds are the prompt's values; check them after a few weeks of use.

## Results

| Check | Result |
|---|---|
| Tests (`npm test`) | 16 files, 188 tests passed (130 at baseline) |
| Lint (`npm run lint`) | No problems |
| Types (`npx tsc --noEmit`) | No errors |
| Build (`npm run build`) | Passed |
| Verify skill | 39 checks passed on real data, 1 on synthetic data |

## Pull request and preview

Pull request: [the-omarfarghaly/Valify-Data-Hub#5](https://github.com/the-omarfarghaly/Valify-Data-Hub/pull/5) (base `claude/zen-curie-ygc18s`). To view locally without a credential: save fixtures as in `.claude/skills/verify-product-pulse/SKILL.md`, then `PP_TODAY=2026-12-16 .claude/skills/verify-product-pulse/scripts/launch.sh 3100` and open `http://localhost:3100/clients`. With a credential, `npm run dev` shows live data. A Vercel preview builds only if the Vercel project deploys branches other than production; I did not deploy.
