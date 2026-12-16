# Client Profile (Level 2): report

Built on 2026-12-16 on branch `feature/client-profile`, from `feature/clients-portfolio` (Level 1 is not merged). Nothing merged or deployed. Client names are real everywhere.

## Requirements not met, or met differently

1. **Journey link filters by client only.** Journey rows are client products, not single services, so there is no service filter there. A read-only `?client=` filter was added to Journey (P-03).
2. **Weekly chart not shown in a screenshot.** The switch over 90 days is covered by unit tests; a real weekly view needs two more large fixtures (P-11). The 90-day screenshot shows the daily chart at the limit.
3. **A third peer sentence.** Real data has other clients rising while this client dropped, so "Other clients using {service} rose to {X}%." was added next to "stayed at" and "also dropped, to" (P-04).
4. **Row highlight lasts 1 second**, longer than the motion skill's 300 ms tokens; opacity only, off with reduced motion (P-08).
5. **Service display names** come from the list the Journey page already used, now shared in `config/services.ts` (owner answer, P-13). Services not on the list show their stored name with spaces.
6. **`/ui-polish` not run as a command.** Its server failed to connect (network rule). Audit fixes were applied directly in the existing style.
7. **First transaction** is in the client facts but not shown, to keep one summary line (P-07).

## What was built

- **Page:** `/clients/[clientId]` replaces Level 1's minimal client page. Header (back link restoring Level 1, real name, "{High|Medium|Low} importance" and "SDK" or "API" labels, environment and range, summary line), up to 3 service cards with what other clients saw, a daily (or weekly) volume chart, the services table with View failures and View journey, the Updated line with Refresh now, and the states (loading, error, no calls in the period, new client, not found).
- **Components (`components/client-profile/`):** ClientHeader, ServiceAttentionCards, DailyVolumeChart, ServicesTable, ProfileSections, ProfileLoading, one CSS module. Reused from Level 1: StatusPill, HeaderControls (with search off), DateRangeControl, VolumeChange (moved to its own file), ClientsError, UpdatedLine, card, table and skeleton styles.
- **Logic:** `lib/clients/profile.ts` (per-service model, peers, chart points), `identity.ts` (which client an ID names), `chart-scale.ts`; `lib/data/client-profile.ts` (one data function).
- **Changed in Level 1:** service wording in `signals.ts` (same rules), Client Profile settings in `clients.config.ts` (`peerMinClients`, `maxServiceCards`, `dailyChartMaxDays`, `weeklyStepDays`), `portfolio.ts` returns importance and SDK use for every client key, shared helpers (`normalizeClientId`, `changePct`, `pointsChange`, `SEVERITY_RANK`), `failuresHref` takes a service, links to a client carry the whole Level 1 URL, `PP_TODAY` moved into the shared `todayCairo` (P-02).
- **Changed in Failures:** the signature classifier moved to `lib/failures/signature-classifier.ts`, shared with the Client Profile. No behavior change (the Failures page opened from a client row renders with data).
- **Changed in Journey:** `?client=` filter with "Showing {client} only." and "Show all clients"; it matches a client across its account names.
- **Shared:** `PulseHeader` slots above and beside the title; `cairoDate`; fixture script knows the Failures and lifetime queries and reads booleans and digit-only codes.
- **Definitions page:** Other clients, Service stopped, Weekly points, Our side and User side.

## Data sources

- The Failures base (`FAILURES_SQL` on `public_transaction`: day, service, `organization_name`, `status`, `error_codes`, `ml_errors` codes), the same cached result as `/failures`: calls, successes, failure reasons, other clients.
- Level 1's Clients Portfolio: importance, SDK use, status rules.
- New `LIFETIME_SQL`: first and last call per account name (`time`, `organization_name`, `environment`), 1.7 GB per run, cached 12 hours.
- Checks: the Failures base and Level 1 agree exactly (4,409,434 calls for 30 days, 9,840,136 for 90 days, 2,051,508 for 25 Nov to 6 Dec 2026); per-client volumes match the portfolio (Klivvr 545,564). Details in `DATA.md`.

## Decisions (full text in `DECISIONS.md`)

P-01 branch from Level 1, pull request against it · P-02 one today pin for every page (dev only) · P-03 Journey client filter, no service filter · P-04 "rose to" peer sentence · P-05 Our side (Valify platform), User side (user capture or input), no label otherwise · P-06 card sentences name the service; no traffic is "Service stopped" · P-07 first transaction kept, not shown · P-08 1 s row highlight · P-09 neutral chart line · P-10 Level 1 row journey checks the new page · P-11 weekly chart proven by tests · P-12 review items kept (SDK/API words, side labels, own counting loop, short waits in journeys, Failures file size).

## Audit and review

**Fixed:**
- UX audit: "Client not found" now links back to Clients Portfolio; 44 px touch targets for the row links and the back link.
- Found while building: a server component called a helper from a client file (moved to `profile.ts`); card sentences were bold (own line style); the 3-column card grid could lose to Level 1's 5-column rule.
- Independent diff review: a failure reason's share counted excluded legacy rows; other clients were counted by account name; listed clients linked with a different account than Level 1; the last transaction used the UTC date; ticks could be fractional. Tests added for each. Copies replaced with shared helpers; dead CSS and an unused value removed (the cache time is now shown as Level 1's Updated line).

**Left open:** thresholds and `peerMinClients` to review after real use; display names for the services not on the list; Service health and Failures could use the same names. Owner answers recorded: Nawy and Valify stay separate; service display names yes (P-13).

## Evidence

Screenshots in `docs/client-profile/screenshots/` (real data, real names):

| File | Proves |
|---|---|
| `profile-flagged.png` | Safe live bundle: 3 cards by severity, each with what other clients saw (rose to, stayed at, also dropped); labels; chart; table with reasons and side labels |
| `profile-healthy.png` | Klivvr (two account names joined): "Nothing needs attention for this client in this period." |
| `profile-new.png` | Empire of Gold: every service New, no comparisons |
| `profile-90d.png` | Last 90 days: summary and cards follow the range; still daily points |
| `profile-custom.png` | 25 Nov to 6 Dec 2026: cards compare with the previous 12 days |
| `profile-mobile-375.png` | 375 px: blocks stack, chart full width, no page-wide scroll |
| `profile-failures-from-row.png` | View failures opens Failures filtered to the service and client |
| `profile-back-restores-level1.png` | Back link returns Level 1 with 90 days, search "nawy", Low importance and client sort |
| `profile-dark.png` | Dark theme |

Verify skill: 13 Client Profile journeys, **37 checks passed**, including axe-core WCAG AA with no violations (light and dark), card click focusing and highlighting the row, chart points by keyboard, View journey, no-traffic and not-found states. Level 1's 12 journeys and Service Performance also pass.

## Results

| Check | Result |
|---|---|
| Tests (`npm test`) | 217 passed (188 at baseline), Level 1 tests included |
| Lint | No problems |
| Types | No errors |
| Build | Passed |
| Verify skill | All journeys pass (Service Performance, Clients Portfolio, Client Profile) |

## Pull request and preview

Pull request: [the-omarfarghaly/Valify-Data-Hub#6](https://github.com/the-omarfarghaly/Valify-Data-Hub/pull/6) (base `feature/clients-portfolio`). To view locally without a credential: save the fixtures listed in `.claude/skills/verify-product-pulse/features/client-profile.md`, run `PP_TODAY=2026-12-16 .claude/skills/verify-product-pulse/scripts/launch.sh 3100`, then open `http://localhost:3100/clients/safe-live-bundle`. With a credential, `npm run dev` shows live data. I did not deploy.

## After review (2026-12-16)

- **Service usage labels** (P-14): "Not adopted" for eight rarely used services, "No longer used" for `aml_general_inquiry` (heavily used until Dec 2024). Display names now also on Service health and Failures.
- **Refresh proven** (P-15): "Refresh now" and a browser reload run every BigQuery query again (2 on Clients Portfolio, 4 on the Client Profile); a normal visit uses the 12-hour cache. Each real query is logged.
- Results: 222 tests, lint, types and build pass; every verify journey passes.

