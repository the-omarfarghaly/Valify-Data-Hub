# Product Pulse: Handover

> **Written:** 2026-11-30, at the end of iteration 1 (Service Performance page).
> **Updated:** 2026-12-03, at the end of iteration 2 (Failures page, merged in [the-omarfarghaly/Valify-Data-Hub#1](https://github.com/the-omarfarghaly/Valify-Data-Hub/pull/1)).
> **Branch:** `claude/zen-curie-ygc18s` is the repository's default branch and holds all merged work. There is no `main` branch. Work for a new iteration goes on a session branch and reaches the default branch through a pull request.
> **For:** whoever builds the next iteration, a person or a Claude session.

This document tells you what exists, why it was built that way, what is still open, and exactly how to continue. Read it top to bottom once. After that, use it as a reference.

---

## Why this data hub exists (product perspective)

### The problem

Valify sells verification services (OCR, liveness, face match, document verification, identity and credit inquiries, sanctions screening, OTP) to banks, fintechs and other regulated clients in MENA. Every one of those services produces data in BigQuery on every call. Before this project, getting an answer to "is something wrong?" meant someone writing SQL by hand against tables with known traps:
- status stored as text in some tables and as true/false in others
- three different time formats
- error codes stored as quoted text, not JSON
- a non-production environment named `stage`, not `sandbox` as the docs said

Answers came late, depended on who wrote the query, and were hard to compare from one person to the next.

The project owner's framing: **Product and Tech teams open this page when something looks wrong and need to know in a few seconds which service to look at.** That is the job.

### What the hub is meant to be

**Valify Data Hub** (this repository) is the home for internal product analytics. **Product Pulse** is its first product: a small set of pages where **each page answers one question and leads to one decision.** That rule is the product's spine:

| Page | Question | Decision it supports |
|---|---|---|
| Pulse | Is anything on fire, and what changed? | Do I need to act today, and where? |
| Service Performance | Which service is degrading, and is it our fault? | Which team picks this up: our engineering, a provider, or the client? |
| Journey | Where do users fall out, and who feels it worst? | Which step of the user journey to fix first, and for which clients |
| Definitions | What does each number mean? | Can I trust and repeat this number? |
| Failures | Why are transactions failing, and who can fix it? | Which team or client to contact first |

Three principles make it more than a set of charts:
1. **One trusted definition per number.** Every metric is defined once, checked against BigQuery, and written down (`docs/bigquery-kb.md`, later the Definitions page). Two people looking at "success rate" should see the same thing.
2. **Comparison, not just totals.** A number alone says little. Each view compares a period with the one before and says plainly whether it got worse, better or stayed stable, with thresholds kept in one place (`config/thresholds.ts`).
3. **Safe by default.** Read-only access, status never shown by color alone, and every view shareable as a link, so a conversation in Slack starts from the same screen. **Client names are shown as stored** (no masking, no hashing): this is an internal, confidential tool (owner decision, 2026-11-30, which replaced the earlier masking rule).

### Who benefits, and how

- **Product managers:** see service health and journey drop-off without waiting on a query, and back roadmap decisions with consistent numbers.
- **Engineering and on-call:** spot a degrading service, then use the Failures page to see whether the failures point to our system, a provider, the client's integration or the end user, and which clients are affected.
- **Leadership and client-facing teams (later):** a shared, plain-English view of how services perform.

### How it can be extended

The architecture was built for this: one read-only data layer (`lib/bigquery/`), one typed data function per page (`lib/data/`), shared page frame (`components/pulse/`), and thresholds and tokens in config. Adding a page or a data source should not require reworking what exists (see section 11).

The data sources below are **confirmed to exist** in BigQuery (see `docs/bigquery-kb.md`). Which extensions to build, and in what order, is a product decision for the owner; these are options, not commitments.

**Within Product Pulse (planned):**
- **Cause column** for Service Performance, reusing the Failures page's category config (backlog B3). The Failures page already gives the drill-down by category, code, client and day.
- **Latency and volume views**, as separate views or subpages, as the owner asked (B5, B6).
- **Pulse** as the landing page and **Definitions** as the single source of meaning (B7, B8).
- **Journey**, using `public_bundlesession` (user journeys) and `public_servicesession` (each service step inside a journey), plus the mobile SDK telemetry tables (`public_sdkeventlog`, `public_sdkeventaction`, `public_sdkeventerror`) for on-device drop-off. Note from the KB: SDK telemetry only covers clients that integrate the SDK, so API-only clients have no on-device visibility.

**Beyond Product Pulse (possible new products in the hub):**
- **Verdict quality views**: liveness pass rate and document decision rates (APPROVED, DECLINED, FAILED), which differ from API success. The fields are mapped in the KB. Liveness verdicts are in `meta_data`, which costs about 13.7 GB per scan and needs a cheaper design (for example a scheduled summary table) before going on a dashboard. Document decisions are in `ml_errors`, which is cheap (about 0.23 GB; KB section 10, corrected 2026-11-30).
- **Commercial views**: contract consumption, billable usage, monthly recurring revenue and alerts from the `contract_management_reporting_views` dataset. These already exist in that dataset as views; the hub could show them next to service health, so a quality drop can be read against a client's contract and usage. This touches finance data, so it needs the owner's and finance's agreement on access.
- **Alerts**: once thresholds have been tuned (B9), the same rules that mark a service "Worse" could send a message to Slack or email, so people do not have to open the page to find out.
- **Release and model impact**: the KB records events such as the liveness pass-rate drop on 2026-11-10 with an unknown cause. A view that lines up service changes against version fields (`api_version`, `service_version`) would help answer "did our release cause this?".

### What success looks like

The owner has not set targets. Reasonable signals to agree on with them:
- the page is the first link shared when someone asks "is X broken?"
- fewer ad-hoc SQL requests to whoever owns the data
- disagreements about what a number means get settled by the Definitions page, not a meeting

---

## 0. Start here (read in this order)

1. **This file**, sections 1 to 4. It takes about 15 minutes.
2. **`CONTEXT.md`**: the product goal, the users, the non-negotiable rules, and every decision made so far.
3. **`docs/bigquery-kb.md`**: how Valify's BigQuery data works. Section 10 covers Service Performance, section 11 the Failures page, section 12 the ML internal error codes.
4. **`docs/error-codes.md`**: every error code, its format, and the proposed category model. It replaces `docs/error-code-fault-mapping.md` (kept for history only).
5. **`config/error-categories.ts`**: the mapping the Failures page actually uses.
6. **`docs/design-gaps.md`**: where and why the Service Performance build differs from its design.

Rule from the project owner: **read `CONTEXT.md` and `docs/bigquery-kb.md` at the start of every task, then confirm details in BigQuery directly.** Never guess a table, field, metric or threshold.

---

## 1. What this system is

**Valify Product Pulse** is an internal analytics dashboard for the Product and Tech teams at Valify (RegTech: eKYC, identity verification, KYB, sanctions screening, MENA region). Each page answers one question and leads to one decision.

| # | Page | Question | Status |
|---|---|---|---|
| 1 | Pulse | Is anything on fire, and what changed? | Not started (nav shows "soon") |
| 2 | **Service Performance** (shown as "Service health") | Which service is degrading, and is it our fault? | **Built.** "Is it our fault" is pending (Cause column) |
| 3 | Journey | Where do users fall out, and who feels it worst? | Not started |
| 4 | Definitions | What does each number mean? | Not started |
| 5 | **Failures** | Why are transactions failing, and who can fix it? | **Built** (iteration 2). Categories are a proposal, not signed off |

**Users** open the page when something looks wrong and need to know in a few seconds which service to look at.

### 1.1 What works today

- Live page on Vercel (project name not recorded, see section 7.3) at `/service-performance`; `/` redirects there.
- Per service, for Production or Stage, for a chosen period: **calls**, **success rate**, **success rate change** vs the previous period of the same length, **status** (Worse, Stable, Better, Can't compare), and a volume flag.
- Filters: Environment (Production, Stage) and Period (7, 30, 90 days, Custom). Kept in the URL.
- Sorting on every column except Cause, both directions. Kept in the URL.
- Light and dark themes, reduced motion, keyboard access, WCAG AA (checked with axe-core).
- States: loading, empty, error with retry, nothing to compare.
- Results cached for 12 hours. "Refresh now" and a browser reload query BigQuery again (2026-11-30).

**Failures page (`/failures`):**
- Totals: "Failed transactions" and "Failures with a reason", each with a one-line definition the user can open.
- Category tiles under "Proposed categories", in two groups: "Has a reason" (Valify platform, Third-party provider, Client integration, User capture or input, Legitimate decline) and "No reason or not assigned" (Owner not confirmed, Failed with no error code, Unmapped). Selecting a tile filters the page; a selected tile shows "Selected" and uses `aria-pressed`. The "Failed with no error code" tile names its top service live.
- Tab "All clients": error log with 7 columns (Code and reason, Category, Count, Share of failures, Rate change, Clients affected, Client pattern) and a total row; the rows always add up to the total.
- Tab "By client": "Clients with a higher rate than others", then a searchable client picker that shows one client's full error log.
- Detail panel per code: category, who can fix it, client pattern, notes, ML codes with stored values, daily trend against the previous period, clients and services. Full width with a Close button on narrow screens.
- Filters: Environment, Period and Service (server side), plus category, tab, open code and client (browser side). All in the URL.
- CSV export on every table. States: loading, empty, error with retry, "Nothing to compare with", and the panel's own loading, error and empty states.

### 1.2 What does not work yet

- **Cause column** on Service Performance still shows "Coming soon". The mapping now exists (`config/error-categories.ts`) but is not signed off (section 9.1, backlog B3).
- **Failures categories and thresholds are proposals.** The page says "Proposed categories". The thresholds in `failureThresholds` are proposed starting values (section 4.2).
- **No design review of the Failures page yet.** The owner deferred it to a review of the whole site (backlog B13).
- **Latency** is not shown. Blocked on engineering confirming what `last_updated` means (section 9.2).
- **No automated tests.** Logic was checked by scripts and browser runs during the build, but nothing runs in CI.
- **Credentials are a personal Google login** (the project owner's), not a service account. See section 7.

---

## 2. Architecture

### 2.1 Stack

| Part | Choice | Version |
|---|---|---|
| Framework | Next.js, App Router, TypeScript | Next 15.5, React 19.1 |
| Data | Google BigQuery via `@google-cloud/bigquery` | 9.x |
| Hosting | Vercel (Hobby plan, see 7.4) | |
| Styling | CSS Modules + CSS variables (no Tailwind) | |
| Fonts | Montserrat, self-hosted via `next/font/local` | |

### 2.2 How a request flows

```
Browser  GET /service-performance?env=stage&period=7&sort=calls&dir=desc
   |
   v
app/service-performance/page.tsx           (server component, force-dynamic)
   | parseFilters()  -> env, period, date range (Cairo days)
   | parseSort()     -> sort key and direction
   |
   +--> <PulseHeader>  with <UpdatedLine> inside <Suspense>
   +--> <Filters>      (client: changes the URL with router.push)
   +--> <Suspense key=env:start:end fallback=<LoadingState>>
            <Results>  (server)
               getServicePerformance(env, range)
                  React cache()        -> one query per request, shared with UpdatedLine
                  unstable_cache()     -> 12 hour cache, tag "bigquery"
                  runQuery()           -> read-only guard, 5 GiB cost cap, BigQuery
               buildViewModel(rows)    -> status, flags, counts
               -> <ErrorState> | <EmptyState> | <ResultsView> (client: sorting, animation)
```

Key points:
- **BigQuery is only called on the server.** `lib/bigquery/client.ts` imports `server-only`, so a client import fails the build.
- **The Suspense key is the filter set.** Changing environment or dates remounts the results and shows the loading skeleton. Sorting does not change the key: it sorts in the browser and updates the URL with `history.replaceState`, with no server round trip.
- **Two caches.** `cache()` from React removes duplicate calls inside one request (the header and the table use the same data). `unstable_cache` keeps results across requests for 12 hours, keyed by environment and dates.
- **Refresh now** calls a server action (`app/service-performance/actions.ts`) that runs `revalidateTag("bigquery")`, then `router.refresh()`. **A browser reload does the same automatically** (owner decision, 2026-11-30): `RefreshButton` checks `performance.getEntriesByType("navigation")[0].type === "reload"` once per loaded document. Link navigation and filter changes still use the 12-hour cache. The page first shows the cached numbers, the button reads "Refreshing from BigQuery", then the new numbers and "Updated" time appear.

**Failures page flow:**
```
Browser  GET /failures?period=30&service=ocr&category=provider&tab=clients&code=4201
   |
   v
app/failures/page.tsx                         (server component, force-dynamic)
   | parseFilters() -> env, period, range;  parseView() -> service, category, tab, code, client
   +--> <Filters keepParams=...> with <ServiceFilter> inside (service list from the same cached query)
   +--> <Suspense key=env:start:end:service fallback=<FailuresLoading>>
            <FailuresResults> (server)
               getFailureBase(env, range)   -> FAILURES_SQL, one query, compact result, cached 12 hours
               aggregate(base, {service})   -> lib/failures/compute.ts (pure)
               computeSummary / computeErrorLog / computeClientErrorLog / computeCodeDetail
               -> <ErrorState> | <FailuresEmpty> | <FailuresView> (client)
```
- Category, tab, open code and client change in the browser only (`history.replaceState`), with no server round trip.
- The detail panel loads through the server action `loadCodeDetail` (`app/failures/actions.ts`), which reads the same cached query. A shared link with `?code=` gets its detail from the server render.

### 2.3 File map

| Path | What it does | Touch it when |
|---|---|---|
| `app/layout.tsx` | Fonts, global CSS, theme script that runs before paint | Adding global providers or fonts |
| `app/page.tsx` | Redirects `/` to `/service-performance` | Pulse page is built (point `/` at it) |
| `app/service-performance/page.tsx` | Page shell: reads URL, lays out header, filters, results | Adding sections to this page |
| `app/service-performance/actions.ts` | Server action for "Refresh now" | Changing refresh behavior |
| `components/pulse/` | Shared frame for every Pulse page: `PulseHeader` (nav, title, artwork), `ThemeToggle`, `icons`, `pulse.module.css` | Adding a page to the nav (`PAGES` in `PulseHeader.tsx`) |
| `components/service-performance/DataSections.tsx` | Server components `Results` and `UpdatedLine`; error handling and logging | Changing what happens on load or failure |
| `components/service-performance/ResultsView.tsx` | Client: summary cards, table, sorting, count-up and row animations, footnote | Most UI changes to the table |
| `components/pulse/Filters.tsx` | Client: environment and period controls, custom date form, shared by every page. `keepParams` keeps a page's own URL parameters; `children` adds page controls | Adding a filter |
| `components/service-performance/States.tsx` | Loading skeleton and empty state | |
| `components/service-performance/ErrorState.tsx` | Error card with "Try again" | |
| `components/service-performance/RefreshButton.tsx` | "Refresh now", and the automatic refresh on a browser reload (used by both pages) | Changing refresh behavior |
| `app/failures/page.tsx` | Failures page shell | Adding sections to this page |
| `app/failures/actions.ts` | Server action `loadCodeDetail` for the detail panel | |
| `components/failures/FailuresSections.tsx` | Server: `FailuresResults`, `FailuresUpdatedLine`, error handling | Changing what happens on load or failure |
| `components/failures/FailuresView.tsx` | Client: totals, category tiles, filter line, tabs, footnote | Most UI changes |
| `components/failures/ErrorLogTable.tsx`, `ClientsTab.tsx`, `DetailPanel.tsx`, `TrendChart.tsx`, `Definition.tsx` | Error log, By client tab and picker, detail panel, inline SVG chart, definition buttons | |
| `components/failures/ServiceFilter.tsx`, `ServiceSelect.tsx`, `FailuresStates.tsx`, `failures.module.css` | Service filter, loading and empty states, styles | |
| `config/error-categories.ts` | **The only place** that maps a code to reason, category and who can fix it; ML code rules; `classifyFailure()` | Category sign-off, a new code, a confirmed owner |
| `lib/data/failures.ts`, `lib/data/failures-types.ts` | `FAILURES_SQL`, the compact cached result, the four data functions, shared types | Changing what data the page gets |
| `lib/failures/compute.ts` | Pure logic: counts, rates, ratios, rate change, client pattern, code detail | Changing a metric or rule |
| `lib/failures/format.ts`, `url.ts`, `csv.ts` | Wording, definitions and number formats; URL parameters; CSV export | Changing a label or definition |
| `config/thresholds.ts` | Every status and flag threshold | Changing what counts as Worse, Better, or a volume flag |
| `lib/bigquery/client.ts` | The only BigQuery client: credentials, read-only guard, cost cap | Changing credentials or cost limits |
| `lib/bigquery/cache.ts` | `cached()` wrapper, 12 hour revalidate, `refreshAll()` | Changing cache time |
| `lib/data/service-performance.ts` | The SQL and the typed data function `getServicePerformance` | Changing what data the page gets |
| `lib/data/service-performance-types.ts` | Shared types, `ENVIRONMENTS`, `DATA_START` dates | Adding an environment |
| `lib/dates.ts` | Cairo dates, ranges, formatting | |
| `lib/service-performance/filters.ts` | URL to filters and back, presets, defaults | Adding a URL parameter |
| `lib/service-performance/view-model.ts` | Pure logic: status per service, volume flags, counts | Changing status rules |
| `lib/service-performance/sort.ts` | Pure logic: sort keys, directions, URL params, labels | Adding a sortable column |
| `styles/tokens.css` | Valify brand tokens + light and dark theme variables + status colors | Changing colors |
| `styles/pulse.css` | Keyframes, skeleton shimmer, focus ring, reduced motion, responsive helpers | Changing motion |
| `design/service-performance/` | The original Claude Design handoff bundle (reference only, not served) | Comparing against the design |
| `docs/` | Knowledge base, error codes guide, wiki copy, old fault mapping (replaced), design gaps | Every time you learn something about the data |

---

## 3. The data

### 3.1 Source

- **Project:** `valify-cloud`, **location:** `europe-west1`.
- **Table:** `valify-cloud.valifyanalytics.public_transaction`, one row per API call (about 30.9M rows, about 20 GB). Replicated from the platform database (inferred from naming, not confirmed).
- **Why this table:** it is the only one with error codes, which the "is it our fault" question needs. `contract_management_reporting_views.daily_transactions` is cheaper but has no error codes and does not fully match (see KB Section 10, Open Question #24).

### 3.2 Fields used and what they mean (all verified in BigQuery, 2026-11-29)

| Field | Type | Used as | Verified fact |
|---|---|---|---|
| `environment` | STRING | Filter | Only `production` and `stage` exist. The KB once said `sandbox`; that is wrong |
| `service_name` | STRING | Row | Never NULL. 17 services in production in the last 30 days, about 23 in stage |
| `status` | BOOLEAN | Success | Real BOOLEAN here (STRING in other tables). Never NULL over 90 days |
| `time` | STRING | Day | UTC text in three formats; see 3.4 |

### 3.3 Metric definitions

| Metric | Definition |
|---|---|
| Calls | Number of rows in the period |
| Success rate | Rows with `status = true` divided by all rows |
| Success rate change | Current success rate minus previous success rate, in percentage points |
| Volume change | (Current calls minus previous calls) divided by previous calls, in percent |
| Period | Whole Cairo calendar days. Presets end yesterday (last complete day). Custom may end today |
| Previous period | Same number of days, ending the day before the selected start |

**Caveat that matters:** for `liveness_detection` and `document_verification`, `status = true` means the API call worked, not that the person passed liveness or the document was approved. The verdicts are in `meta_data` and `ml_errors` (KB Table 3 gotchas). The page does not say this yet (backlog item B2).

### 3.4 Gotchas that will bite you

1. **`time` is text in three formats:** `2026-11-28 12:07:47.018957+00:` (truncated offset), `2026-11-28 09:29:56.834089+00:00`, and `2026-11-19 20:19:35+00:00` (whole seconds). The KB's older "safe" pattern drops the third. Use:
   ```sql
   SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC')
   ```
2. **Day boundaries are Cairo time** (`DATE(ts, 'Africa/Cairo')`), to match the Contract Management portal. Pre-filter with `SUBSTR(time, 1, 10)` and one day of margin, then apply the exact Cairo filter. The SQL already does this.
3. **`error_codes` is not JSON when populated.** It is quoted text like `"4201 - Incorrect document type..."`, sometimes in Arabic. Empty is `{}`. The Failures page extracts with `REGEXP_EXTRACT(error_codes, r'^"?\s*(\d{3,5})')`; it agreed with the older `r'(\d{4}) - '` on every row from 2026-09-01 to 2026-11-30.
4. **Never read `meta_data` on a schedule.** The tables are not partitioned, so a query scans whole columns. `meta_data` alone is about 13.7 GB, which the 5 GiB cap refuses. **[Corrected 2026-11-30]** `ml_errors` is cheap (about 0.23 GB); the Failures query reads it and scans 2.66 GB in total.
5. **Data starts** on 2019-12-02 (production) and 2019-09-06 (stage). These dates are in `DATA_START` and drive the "nothing to compare" message.
6. **The stage environment is noisy:** many test services with 1 to 30 calls. The 100 call minimum (section 4) keeps them out of Worse and Better.
7. **`ml_errors` for iScore contains national ID numbers.** Never return its text to a page. The Failures query returns only flags and short stored values.

### 3.5 The SQL

It lives in `SERVICE_PERFORMANCE_SQL` in `lib/data/service-performance.ts`. Parameters: `@environment`, `@start_date`, `@end_date` (YYYY-MM-DD strings, cast with `DATE()` in SQL), `@tz` (`Africa/Cairo`). It returns one row per service with current and previous calls and successes. To run it by hand (for example through the BigQuery MCP connector), replace the parameters with literals.

**Reference numbers to sanity-check against** (production, 30 Oct to 28 Nov 2026 vs 30 Sep to 29 Oct 2026): `ocr` 691,470 calls at 94.62%; `biometrics` 1,247 calls at 76.34%, down 2.09 points (the only Worse). Production, 2 to 31 Dec 2019: `ocr` 144 calls at 59.03% (matches the design's own example).

### 3.6 Costs

Each uncached query bills about 1.8 GB (Service Performance) or 2.66 GB (Failures) to `valify-cloud` (Valify's billing account, not the person logged in). The queries read the same columns whatever the range, so cost does not grow with longer periods. Cached results last 12 hours per environment and date range. **Every "Refresh now" and every browser reload is a new query.**

### 3.7 Failures page data

- **Query:** `FAILURES_SQL` in `lib/data/failures.ts`. Parameters: `@environment`, `@start_date`, `@end_date`, `@tz`, `@dv_service`, `@iscore_service`, `@iscore_like`. It returns one row per day, service, client and distinct failure key (code, document_verification `failure_code`, iScore flag, first ML code, short ML value), with a count. Successful rows collapse into one key per day, service and client, so rate denominators come from the same query. About 29,000 rows for a 90-day view.
- **Cache limit:** Next.js refuses to cache any entry over 2 MB, so the result is stored in a compact indexed form (`compact()`); a warning is logged if it grows past the limit.
- **Classification** happens in TypeScript, from `config/error-categories.ts` only. Key rules (all owner decisions, 2026-11-30):
  - A failure is `status = false`. Legacy `ValificationErrorCodes.*` and the 4 junk rows are excluded. Codes are grouped by leading digits, never by message.
  - `document_verification`: `core_bridge.failure_code` decides. UNSUPPORTED_DOCUMENT (4201), UNREADABLE_DOCUMENT (4204) and OCR_ENGINE_FAILED (4004) count under their public code. REQUEST_CANCELLED, OCR_ENGINE_UNAVAILABLE and IMAGE_STORAGE_UNAVAILABLE are "Owner not confirmed", one line each.
  - 5015 with "IScore Interface Error" in `ml_errors` is "Third-party provider".
  - 4001, 5009 and 5015 are "Valify platform" only when `ml_errors` holds ML 700, 703, 706, 7000 or a 90x code; otherwise "Owner not confirmed". ML 816 (check digits) and the undocumented 704 and 707 stay "Owner not confirmed".
  - 4201's reason is the stored message, "Incorrect or unsupported document type". Its passport_ocr note shows ML 804 and 801 with stored values. The Amazon annotation figure (42.1%) is excluded: BigQuery is the only source of facts for this page.
- **Rates:** a code's rate is its failures divided by all transactions in the services where the code occurred, in the selected or previous period. Client rate is the same for one client. Ratio is client rate divided by overall rate.
- **Reference numbers** (production, 31 Oct to 29 Nov 2026, checked against an independent query on 2026-11-30): 216,950 failed transactions; Valify platform 24, Third-party provider 193, Client integration 6,641, User capture or input 59,323, Legitimate decline 2,077, Owner not confirmed 16,189, Failed with no error code 132,503, Unmapped 0; 4201: 47,400 (21.8%), 37 clients; thndr 4201: client rate 11.6%, overall 4.09%, ratio 2.8; thndr 4205: 0.82%, 0.28%, 2.9.

---

## 4. Status logic and thresholds

All in `config/thresholds.ts`, applied in `lib/service-performance/view-model.ts`. Chosen by Claude on the owner's instruction "not super strict" (2026-11-29).

| Rule | Value | Effect |
|---|---|---|
| `successRatePts.red` | 2 | Down 2.00 points or more is **Worse** |
| `successRatePts.green` | 2 | Up 2.00 points or more is **Better**; in between is **Stable** |
| `minCallsToCompare` | 100 | Fewer than 100 calls in either period is **Can't compare** ("Fewer than 100 calls") |
| `volumeChangePct.drop` | 50 | Calls down 50% or more shows "Big drop" |
| `volumeChangePct.rise` | 100 | Calls up 100% or more shows "Big rise" |

Details:
- Status compares the change **as shown, rounded to 2 decimals**, so "-2.00" and "Worse" always agree.
- No earlier calls means **Can't compare** ("No earlier data"). If every row is in that state, the page shows the "Nothing to compare with" banner.
- Volume flags do not change status.
- Services with zero calls in the selected period are hidden.

**Why these numbers:** in a normal week, most production services moved less than 2 points and volume moved up to 37%. Re-check them after a month of real use (backlog B9).

### 4.2 Failures page thresholds (proposed, `failureThresholds`)

Proposed starting values kept by the owner on 2026-11-30, still marked as proposed. Applied in `lib/failures/compute.ts`.

| Rule | Value | Effect |
|---|---|---|
| `higherThanOthers` | ratio 2.0 or more, and 30 or more failures | "Higher than other clients" |
| `mostlyOneClient.minShare` | 0.8 | "Mostly one client". Not shown when only one client used the code's services: "Only one client uses this service" instead |
| `manyClientsSameDay` | 3 or more clients, each at least 3 times its previous daily average and at least 10 failures | "Many clients on the same day" (can point to an incident) |
| `rateChange` | 20% or more change in the rate, with 30 or more failures in one period | Worse or Better, shown in words ("Rate up 25.0% vs previous 30 days"). The 2-point rule from Service Performance is not used: code rates are often below 1% |

Client pattern priority: Only one client uses this service, then Many clients on the same day, then Mostly one client, then Several clients. Distributions measured on 2026-11-30 (production, 31 Oct to 29 Nov vs 1 to 30 Oct): 35 client and code pairs reach ratio 2.0 with 30 or more failures (45 at 1.5, 19 at 3.0); 18 of 27 codes have one client with 80% or more (13 at 90%); the same-day rule flags 6 codes; the 20% rate rule marks 11 codes Worse and 7 Better.

---

## 5. The UI

### 5.1 Design source

The Claude Design handoff is committed in `design/service-performance/`. `Main.dc.html` holds the full template and its logic; the other `.dc.html` files are the same template in different states. To view it, run a static server in that folder (`python3 -m http.server`) and open `Main.dc.html`. Every intentional difference is listed in `docs/design-gaps.md` (14 items).

### 5.2 URL parameters (shareable links)

| Param | Values | Default |
|---|---|---|
| `env` | `production`, `stage` | `production` |
| `period` | `7`, `30`, `90`, `custom` | `30` |
| `from`, `to` | `YYYY-MM-DD` (only with `period=custom`; `to` cannot be after today) | |
| `sort` | `status`, `service`, `calls`, `rate`, `rateChange` | `status` |
| `dir` | `asc`, `desc` | depends on column |

Invalid values fall back to the defaults silently. Defaults are left out of links to keep them short.

**Failures page** uses `env`, `period`, `from`, `to` as above, plus:

| Param | Values | Default |
|---|---|---|
| `service` | a `service_name` | all services |
| `category` | a category id from `config/error-categories.ts` (`user_input`, `decline`, `client_integration`, `valify_platform`, `provider`, `no_code`, `owner_not_confirmed`, `unmapped`) | none |
| `tab` | `clients` | All clients |
| `code` | a log key, for example `4201` or `5015:REQUEST_CANCELLED` | panel closed |
| `client` | a client name | none |

### 5.3 Sorting

- The first click on a column shows problems first: Status worst first, Success rate lowest first, Success rate change biggest drop first, Calls most first, Service A to Z. The second click reverses.
- Rows that cannot be compared always stay at the bottom.
- Within Status: Worse by biggest drop, Better by biggest rise, Stable by most calls.

### 5.4 Accessibility rules (keep them)

- Status is never color alone: always icon + word (+ number).
- All controls are real buttons or links with visible focus (`--focus`, 2px).
- Column headings carry `aria-sort`; sort changes are announced through a hidden live region.
- The scrollable table region is focusable and labelled.
- `prefers-reduced-motion` turns off every animation (CSS in `styles/pulse.css` plus a check in the count-up hook).
- Contrast is WCAG AA in both themes. The design's 90% opacity on the status number failed AA and was removed.

How to check: run axe-core in Playwright against each state, in light and dark (see 8.3).

### 5.5 Copy rules

Plain English. **No em dashes or en dashes anywhere.** Client names are shown as stored (owner decision, 2026-11-30).

Wording rules for every label (owner, Failures page prompt):
- Clear, literal words. No metaphors ("health", "on fire", "hotspot", "noisy"). Category F is "Failed with no error code", not "Silent failure".
- Every label says exactly what it measures, and every metric has a one-line definition the user can open. Definitions live in `DEFINITIONS` in `lib/failures/format.ts`.
- Never show an error code alone; always the code with its reason.
- Every number shows its unit (count, %, or times) and its period.

Note: the nav label "Service health" predates these rules.

---

## 6. Running it locally

```bash
npm install
```
```bash
cp .env.example .env.local
```
Put a credential in `GOOGLE_SERVICE_ACCOUNT_KEY` (section 7), then:
```bash
npm run dev
```
Open http://localhost:3000.

Checks before every commit:
```bash
npx tsc --noEmit
```
```bash
npm run lint
```
```bash
npm run build
```

---

## 7. Credentials and deployment

### 7.1 Current credential: personal Google login (temporary)

The owner cannot create a service account (no IAM rights on `valify-cloud`). So `GOOGLE_SERVICE_ACCOUNT_KEY` in Vercel holds the owner's `authorized_user` file from `gcloud auth application-default login`, base64 encoded. `lib/bigquery/client.ts` accepts both that and a service account key, with no code change.

**Risks:** every visitor queries as the owner; it breaks if the owner revokes the login, loses access, leaves, or Google forces re-authentication. When it breaks, the Vercel logs say `Service Performance query failed (Google login expired ...)`.

**How to renew it (Windows, Command Prompt):**
1. `gcloud auth application-default login`
2. `powershell -NoProfile -Command "[Convert]::ToBase64String([IO.File]::ReadAllBytes($env:APPDATA + '\gcloud\application_default_credentials.json')) | Out-File -Encoding ascii -NoNewline ($env:USERPROFILE + '\pp-key.txt')"`
3. `dir "%USERPROFILE%\pp-key.txt"` (expect 512 bytes)
4. `clip < "%USERPROFILE%\pp-key.txt"`
5. Vercel: Settings, Environment Variables, edit `GOOGLE_SERVICE_ACCOUNT_KEY`, paste, save, then Redeploy.
6. `del "%USERPROFILE%\pp-key.txt"`

Note: in Command Prompt, `Set-Clipboard` failed silently when tried, so use the file and `clip` route above.

### 7.2 Target credential: service account (when an IAM admin can help)

Ask someone with Owner or IAM Admin on `valify-cloud` to:
1. Create service account `product-pulse-reader`.
2. Grant **BigQuery Job User** (project) and **BigQuery Data Viewer** (ideally only on dataset `valifyanalytics`).
3. Create a JSON key, base64 it, and put it in the same Vercel variable. Redeploy.

If key creation is blocked by org policy (`iam.disableServiceAccountKeyCreation`), use Workload Identity Federation with Vercel OIDC instead; that needs a small change in `lib/bigquery/client.ts`.

### 7.3 Vercel

- The owner created the project by importing the GitHub repo. **The project name was not recorded**; Vercel's default would be `valify-data-hub`. Check the Vercel dashboard and write it here.
- A Vercel token is saved as a network secret on the Claude cloud environment "Valify-Data-Hub" (host `api.vercel.com`). It can read the user but **cannot create projects or list teams**, and it did not see the owner's project, so it is not useful for deploys. Create a token with full scope for the right team if a Claude session should deploy.
- Pushes to the linked branch deploy automatically if the project is linked to `claude/zen-curie-ygc18s`. Otherwise use Deployments, then Redeploy.
- Environment variables only apply to new deployments.
- **Deployment Protection** (Settings, Deployment Protection, Vercel Authentication) is still worth turning on for preview URLs. On Hobby it does not cover the production domain; the sign-in in 7.5 protects production.

### 7.5 Sign-in and access (built 2026-12-21)

**What people see.** Every page needs sign-in with a Valify Google account. Only verified `@valify.me` accounts can sign in, and only people on the access list (or super admins) see any page. Access is all pages or nothing.

| Role | Set where | Can |
|---|---|---|
| Super admin | `SUPER_ADMIN_EMAIL` in Vercel | Everything; add, change and remove admins. Cannot be removed from the UI. |
| Admin | Settings | All pages, Refresh now (BigQuery), add, pause and remove viewers, approve requests. |
| Viewer | Settings | All pages. No Refresh, no Settings. Fresh data still comes from the 12-hour cache and the weekly cron. |

People who sign in without access see `/no-access` and can request access; requests appear in Settings. Settings also shows the activity log (sign-ins, refused sign-ins, every access change).

**How it is built.**
- Better Auth (`lib/auth/options.ts`, `lib/auth/auth.ts`) with Google only and `hd=valify.me` (Better Auth checks the hosted domain claim), plus our own check of a verified `@valify.me` email before a user or session is created.
- Postgres (Neon, `DATABASE_URL`): Better Auth tables plus `pp_access`, `pp_access_request`, `pp_audit` (`lib/auth/schema.ts`). `npm run build` runs `scripts/db-migrate.ts` first, so each deploy creates or updates the tables. Safe to run again.
- Sessions live in the database, with no cookie cache, so pausing or removing someone signs them out on their next click. A session expires after 30 days without use, and after 90 days in any case.
- `lib/auth/guard.ts` checks every page (`requireAccess`), Settings (`requireAdmin`) and every server action (`assertAccess`, `assertRefresh`, `assertAdmin`). `middleware.ts` only redirects early when there is no cookie. It is never the only check, because Next.js middleware has been bypassed before (CVE-2025-29927, CVE-2026-44575).
- Refresh buttons render only for admins (`RefreshButton.tsx` and `JourneyRefresh.tsx` wrap the client buttons), and the actions check the role again.
- The weekly cron route needs `CRON_SECRET` (`lib/auth/cron.ts`); without it, the route refuses every call.
- Security headers in `next.config.ts`: `frame-ancestors 'none'` and `X-Frame-Options: DENY` (no embedding), HSTS, `nosniff`, `Referrer-Policy: same-origin`, `Permissions-Policy`, `X-Robots-Tag: noindex`; `robots.txt` disallows everything. Keep `same-origin`: `no-referrer` makes browsers send `Origin: null` on our own POSTs, which breaks sign-in and server actions.
- Fail closed: when any sign-in setting is missing, the sign-in page says it is not set up and every page stays locked.

**Setup (owner).**
1. Google OAuth client. In console.cloud.google.com, signed in with @valify.me, create a project under the valify.me organization (not `valify-cloud`). Google Auth Platform: app name Product Pulse, audience **Internal**. Clients: create a **Web application** client with:
   - Authorized JavaScript origin: the production address, for example `https://<project>.vercel.app`
   - Authorized redirect URI: the same address plus `/api/auth/callback/google`
   If creating the project is blocked, ask IT to do these steps.
2. Vercel, Settings, Environment Variables (Production): `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_URL` (the production address, no trailing slash), `BETTER_AUTH_SECRET` and `CRON_SECRET` (random, see step 3), `SUPER_ADMIN_EMAIL` (your @valify.me address). `DATABASE_URL` comes from the Neon integration; check that it is there.
3. Random secret in Windows PowerShell (run once for each secret):
   `$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`
4. Redeploy. Open the site, sign in, open Settings, add people.

**Preview deployments.** Google only returns to the redirect addresses registered on the client, so sign-in works on the production address only. Preview URLs stay locked, which is intended.

**Local checks.** `PP_DEV_USER=email:role` skips sign-in outside production builds (the verify skill sets `verify@valify.me:super`).

### 7.4 Cost and terms

Everything is $0 to the owner. BigQuery is billed to Valify. Vercel Hobby is free, but **Vercel's terms limit Hobby to non-commercial personal use**; an internal company tool may need a company Vercel team or another internal host. Owner decision (2026-12-21): stay on Hobby for now. Recommended later: a Valify-owned Vercel Pro team.

---

## 8. How to verify changes

### 8.1 Logic

`view-model.ts`, `sort.ts`, `filters.ts` and `dates.ts` are pure. The fastest check is a small script run with `npx tsx` (it resolves the `@/` alias). There is no test runner yet; adding Vitest is backlog item B10.

### 8.2 Data

Run the SQL through the BigQuery MCP connector with literals and compare against the reference numbers in 3.5. Use `dryRun: true` first for any new query to see bytes scanned.

### 8.3 UI without credentials (method used in iteration 1)

A Claude session may have BigQuery access only through the MCP connector, with no key for the app. To check the UI with real data:
1. Run the page's SQL through the MCP connector and save the rows as JSON in the scratchpad, keyed `"<env>:<start_date>"`.
2. Temporarily patch `runQuery` in `lib/bigquery/client.ts` to return rows from that file when an env var such as `PP_LOCAL_FIXTURE` is set.
3. `npx next dev`, then use Playwright (pre-installed) for screenshots, keyboard checks and axe-core.
4. **Revert the patch before committing** (`grep PP_LOCAL lib/bigquery/client.ts` must return nothing).

Gotcha: two dev servers on the same folder share `.next/cache`, so cached results leak between them. Use an uncached date range to test the error state.

**Updates from iteration 2:**
- Large query results: the MCP connector saves any result too large to return into a file under `tool-results/`. Make the query return one JSON string (`CONCAT('[', STRING_AGG(TO_JSON_STRING([...]), ','), ']')`; BigQuery refuses arrays of arrays), then extract it with `jq -r '.rows[0].f[0].v'` into the scratchpad. The data never has to pass through the conversation.
- Name the file `fixture-<env>-<start_date>.json`. **`.gitignore` blocks these files: they hold real client names.**
- A stale cached result survives restarts in `.next/cache` (for example an empty result cached before the file existed). Click "Refresh now", or delete `.next/cache`.
- `pkill -f "next-server\|next start"` does not match (ERE treats `\|` literally). Use `pkill -f next-server` and check `ps` before starting a new server.
- In Playwright, scope client options to the picker's list box (`getByRole('listbox', { name: 'Clients' })`) and type with `getByPlaceholder('Type a client name')`: `getByRole('option')` and `getByRole('combobox')` also match the Service select.

### 8.4 Number check (method used in iteration 2)

1. Load the page with the fixture of the page's own query for the range.
2. Write **new** SQL (not the page's query): a different date parser, its own category CASE from `config/error-categories.ts`, and a separate denominator query.
3. Compare totals, every category, one code (count, share, clients affected), and one client's client rate, overall rate and ratio for two codes. Section 3.7 holds the reference numbers from 2026-11-30; all matched.

---

## 9. Open questions (blocking or important)

| # | Question | Blocks | Who can answer |
|---|---|---|---|
| 9.1 | **Sign-off of the category model** in `config/error-categories.ts` (`docs/error-codes.md` section 4). After sign-off only that file changes, and the "Proposed categories" label can go | Failures labels, Cause column | Product owner |
| 9.7 | Owner of "Owner not confirmed" failures: 5015 with no reason (otp, ocr, iScore without provider payload, egy_nid_transliteration, others), 4001 in ocr and ocr_conf, 5009, and the document_verification reasons REQUEST_CANCELLED, OCR_ENGINE_UNAVAILABLE, IMAGE_STORAGE_UNAVAILABLE. 25,848 rows from 2026-09-01 to 2026-11-30 | Moving them to Valify platform or Third-party provider | Core engineering |
| 9.8 | Meaning of ML 704 and 707 (wiki gives names only) and ML 6001 (in `ml_errors`, not on the wiki) | ML code rules | ML team |
| 9.9 | Where 5045 ("National ID number is incorrect") belongs: now Legitimate decline, as the guide proposed | Category sign-off | Product owner |
| 9.10 | Confirm the proposed `failureThresholds` after real use | Failures patterns and Worse/Better | Product Manager |
| 9.2 | Is `last_updated` minus `time` the API response time, or can `last_updated` change later? (KB OQ #23). Medians look plausible for server-only services (cropper 50 ms, ocr about 2 s) but include user time for liveness (about 25 s) | Latency view | Core engineering |
| 9.3 | Why `daily_transactions` is 11 to 115 calls per week lower than raw for 7 services after aligning to Cairo days (KB OQ #24) | Using the cheaper table | Contract Management portal owner |
| 9.4 | Should "success" mean the verdict for liveness and document verification, not API success? | B2 | Product owner |
| 9.5 | Where should this be hosted long term (Vercel Hobby terms, personal credential)? | Production readiness | IT |
| 9.6 | Vercel project name, and which branch deploys to production (the default branch is `claude/zen-curie-ygc18s`; PR #1 merged into it on 2026-11-30) | Docs, knowing what is live | Owner (check dashboard) |
| 9.11 | `CONTEXT.md` still says "Mask client names by default". The owner replaced that rule on 2026-11-30; update `CONTEXT.md` when convenient | Consistency | Owner |

---

## 10. Backlog for the next iteration (prioritized, with steps)

Each item says why, where to change, and how to check. Do them in order unless the owner says otherwise.

### B1. Warn on volume drops only (small, highest leverage)

**Why:** the design review (2026-11-29) found that "Big rise" uses the same amber warning as "Big drop". In the default 30-day view, 6 of 17 services carry it, mostly planned traffic moves (for example `document_verification` replacing `ocr`). The warning loses meaning.
**Steps:**
1. In `ResultsView.tsx`, `VolumeChange`: for `volumeFlag === "rise"`, render plain `s.sub` text (for example "+222.7% vs previous") without the alert icon or warning color.
2. Keep `volumeChangePct.rise` in the config (it may feed a future volume view) or remove it; update the footnote either way.
3. Update `docs/design-gaps.md` item 6.
**Check:** default view shows the triangle only on drops of 50% or more.

### B2. Explain "success" per service

**Why:** readers may take 69.83% for liveness as a pass rate.
**Steps:** add a short muted note under the service name for `liveness_detection` and `document_verification` ("API success, not pass rate"), or a footnote line; later, move definitions to the Definitions page. Get the owner's answer to 9.4 first if the metric itself should change.

### B3. Cause column ("is it our fault")

**Prerequisite:** 9.1 answered (category sign-off).
**Steps:**
1. Do not add a new mapping file: reuse `config/error-categories.ts` and `classifyFailure()`.
2. Reuse the Failures data: `getFailureBase()` and `aggregate(base, { service })` already give failures per category per service. No new query is needed.
3. In the Cause cell, show the largest category share with an icon and text, and link to `/failures?service=<service>` for the detail.
4. Remove "Coming soon"; update the footnote and `docs/design-gaps.md`.
**Check:** numbers reconcile with the Failures page for the same service and period.

### B4. Row detail (drill-down)

**Why:** a Worse row is a dead end today.
**Steps:** the Failures page covers codes and clients. The smallest step is a link from each Service Performance row to `/failures?service=<service>` with the same `env`, `period`, `from`, `to`. A daily trend of calls and success rate per service is still open; reuse `TrendChart` and load the `dataviz` skill first.

### B5. Latency view

**Prerequisite:** 9.2 answered. Owner wants success, latency and volume as separate views (possibly subpages). Add a view switch or subroutes (`/service-performance/latency`), a new data function with percentiles (`APPROX_QUANTILES`), and latency thresholds in `config/thresholds.ts`.

### B6. Volume view

Same pattern as B5, focusing on call volume trends and drops. Reuse `volumeChangePct`.

### B7. Pulse page (page 1)

"Is anything on fire, and what changed?" Likely a summary across services (Worse count, biggest drops, volume drops) linking into Service Performance. Mark it ready in `PAGES` (`components/pulse/PulseHeader.tsx`) and point `/` at it in `app/page.tsx`.

### B8. Definitions page (page 4)

Render metric definitions, thresholds (read from `config/thresholds.ts`, never duplicated) and data caveats. Move the long footnote there and link to it.

### B9. Review thresholds after a month

Pull 4 to 8 weeks of week-on-week changes per service and check how often each status fires. Adjust `config/thresholds.ts` with the owner.

### B10. Automated tests

Add Vitest for `view-model.ts`, `sort.ts`, `filters.ts`, `dates.ts`, `lib/failures/compute.ts` and `classifyFailure()` in `config/error-categories.ts` (all pure). Add a Playwright smoke test using the fixture approach in 8.3, built properly as a test-only data provider instead of a patch.

### B11. Move to a service account

See 7.2. No code change; swap the Vercel variable and redeploy. Then remove the personal-login notes from `README.md` and this file.

### B12. Small cleanups

- `lib/bigquery/client.ts` uses the deprecated `credentials` option (prints a warning). Switch to an `auth` object when convenient.
- "Refresh now" can be clicked repeatedly, and every browser reload now queries BigQuery too; each clears all cached results (`revalidateTag("bigquery")`, both pages). Consider a short cooldown, or a page-specific tag (`failures`, `service-performance` already exist).
- The design review also suggested a one-line legend under the summary cards and dropping the duplicate number from the status badge (polish).

### B13. Design review of the whole site

The owner deferred `/design-verdict` on the Failures page to a single review of the whole site. Cover both pages, both Failures tabs, the detail panel (desktop and narrow), and the empty and error states, in light and dark. Run axe-core as in 8.3. Fix Critical and Important findings.

### B14. Failures page follow-ups

- The panel's error state and the "Nothing to compare with" banner are built but were not seen in a screenshot; test them with the fixture method (make the fixture switch throw for one range).
- The filter bar is taller on Failures (the Service filter wraps to its own row, three rows with Custom open) and stays at the top while scrolling. Consider putting Service on the first row.
- The error log is sorted by count only; add column sorting if users ask for it (same pattern as `lib/service-performance/sort.ts`).

---

## 11. Conventions for adding things

**A new page:**
1. Confirm every table and field in BigQuery first; write findings into `docs/bigquery-kb.md`.
2. `lib/data/<page>.ts`: one typed function, SQL with `@named` params, `runQuery`, wrapped with `cached(...)` and React `cache()`.
3. `app/<page>/page.tsx` as a server component; reuse `PulseHeader`, mark the page ready in `PAGES`.
4. Put thresholds in `config/`, tokens in `styles/tokens.css`. Build loading, empty, error and edge states.
5. Show client names as stored (no masking; owner decision 2026-11-30). Follow the wording rules in 5.5.

**A new data source:** add its client under `lib/` next to `lib/bigquery/`, keep it server-only and read-only, and document it in the KB.

**Knowledge base:** if BigQuery and the KB disagree, trust BigQuery, mark the KB text **[Corrected YYYY-MM-DD]**, and never delete the old text.

**Commits:** small, descriptive, on the session branch. No model names in commits or code.

---

## 12. Journey page

**Status (2026-12-05):** built on branch `claude/inspiring-hamilton-5bach1` (draft pull request, not merged). Page question: "Where do sessions stop, and which clients are most affected?" Data rules come from **[`docs/Journey_Data_Spec.md`](docs/Journey_Data_Spec.md)**; every rule applied while building is in [`docs/journey/DECISIONS.md`](docs/journey/DECISIONS.md).

**What is on the page**

| Level | Route | Content |
|---|---|---|
| 0 | `/journey` | Filters (environment, period, data source), one summary sentence, a table of client and product rows, sorted Worse first |
| 1 | `/journey?open=<row>` | Opened row: how sessions ended, steps reached, why sessions ended, app facts, links |
| 2 | `/journey/<client>/<row>` | Full report with five tabs: steps and reasons, weekly trend, in the app, came back, sessions |
| | `/journey/how-we-count` | Definitions used on the page |

**Where the data comes from (D-07, D-21, D-24)**

| `JOURNEY_SOURCE` | Source | Cost |
|---|---|---|
| not set, on Vercel production | Live: the app runs the four snapshot queries on the Vercel credential, cached per week. A Vercel cron loads each new week on Monday 04:00 UTC; "Refresh now" runs them at once | About 44.8 GB per run (weekly, plus each Refresh click) |
| not set, anywhere else | Committed `data/journey/snapshot-<date>.json` | 0 at runtime |
| `live`, `snapshot` or `summary` | Forces that source (`summary` reads the weekly summary tables once they exist) | |

- **Names (D-23):** shown in full. From the live query, else `data/journey/names.json` (committed). The bundles split into products are in `data/journey/product-bundles.json` (D-11).
- **When the live run fails** (for example the Google login expired, section 7.1), the page shows the committed snapshot with a notice, and the Vercel logs give the reason.
- **Manual snapshot:** `npx tsx scripts/journey-snapshot.ts --through <last Sunday>`.
- **Data source labels (D-25):** "SDK + API" (Android or iOS SDK) and "API only", explained by an "i" note.
- **Service flow (D-26):** each opened row starts with its expected flow and the service orders its sessions took.
- Client names already in older docs stay as they are (D-22).

**How to check it**

- `npm test` (Vitest, includes the copy scan and the no-names check).
- `npm run build`, then `npm run e2e:journey` (axe-core on every state, light and dark, 1440 and 1024 px, keyboard and badge checks). Add `-- --screens design/journey/screens` to refresh screenshots.

**Open items for humans**

1. Not-started sessions are 0.73% above the spec (outside the 0.5% tolerance). Rerun spec Q1 to find the cause (`docs/journey/RECONCILIATION.md`).
2. Confirm the human checks listed under each decision in `docs/journey/DECISIONS.md`.
3. Weekly refresh: runs automatically on the owner's credential (D-21). Check the first Monday run in the Vercel logs.
4. The research decisions D1 to D8 and the spec open items (Section 9) still stand; see the spec.

---

## 13. History

| Date | Commit | What |
|---|---|---|
| 2026-11-29 | `3be9839` | Knowledge base added with Service Performance findings |
| 2026-11-29 | `b8714d7` | Next.js app, read-only BigQuery client, data function, placeholders |
| 2026-11-29 | `fa02d33` | Page built from the design handoff, all states, accessibility |
| 2026-11-29 | `396701c` | Personal Google login supported as the credential |
| 2026-11-29 | `5c86eb4` | Column sorting; "Change" renamed to "Success rate change" |
| 2026-11-30 | this file | Handover |
| 2026-11-30 | `7204bb4` | `docs/error-codes.md` added |
| 2026-11-30 | `56ef630` | Proposed error categories config; Failures data findings in the KB |
| 2026-11-30 | `0c05d7b` | Failures data functions, compute logic, proposed thresholds; old fault-mapping doc marked as replaced |
| 2026-11-30 | `42ae1ce` | ML code category rules; ML internal error codes in the KB |
| 2026-11-30 | `c769aff` | Failures page built; Filters shared by both pages |
| 2026-11-30 | `e7f6a62` | Browser reload queries BigQuery again; local test data ignored by git |
| 2026-11-30 | `4744f44` | PR #1 merged into `claude/zen-curie-ygc18s` |
| 2026-12-03 | this update | Handover updated for iteration 2 |
| 2026-12-03 | `4c3a4f6`, `99a5fdb` | Journey data availability (Round 1) and KB corrections |
| 2026-12-03 | branch `claude/upbeat-darwin-uual8y` | Journey research Round 2 and Journey Data Spec (Round 3); section 12 added |
