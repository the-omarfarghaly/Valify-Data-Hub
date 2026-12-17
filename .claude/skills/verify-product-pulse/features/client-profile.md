# Client Profile (`/clients/[clientId]`)

## Sub-features
Back link restoring Clients Portfolio, H1 with importance and API or SDK labels, environment and date range, summary line, up to 3 service cards (with what other clients saw) that jump to and highlight the service row, daily (or weekly) volume chart with keyboard points, services table with View failures and View journey, states (no calls in the period, new client, not found).

## How to get to it (user POV)
From Clients Portfolio: click an attention card, click a row, or press "/", type a name and Enter.

## Driving it with Playwright
| Journey | What it proves |
|---|---|
| `profile-from-card` | a Level 1 card opens the client; summary line format |
| `profile-from-search` | "/" + type + Enter opens Safe live bundle; 1 to 3 cards; a card states what other clients saw; labels; axe (light) |
| `profile-card-highlight` | a card click focuses the service row (`#service-<name>`), adds the highlight and scrolls it into view |
| `profile-healthy` | Klivvr from a row: "Nothing needs attention for this client in this period." |
| `profile-new` | Empire of Gold: every service New, no cards |
| `profile-ranges` | 90 days (summary changes, still daily) and custom 25 Nov to 6 Dec (cards say "previous 12 days") |
| `profile-chart-keyboard` | focus the chart, ArrowRight reads "12 Dec 2026: 1,630 transactions" |
| `profile-view-failures` | View failures opens `/failures?service=...&tab=clients&client=...` with data |
| `profile-view-journey` | View journey opens `/journey?client=...` with "Showing ... only." |
| `profile-back` | back link returns to `/clients?range=90d&q=nawy&importance=low&sort=client&dir=asc` with search, filter and range restored |
| `profile-states` | Khazna: no calls in the period with its last transaction; unknown ID: "Client not found" |
| `profile-mobile` | 375 px: no page-wide scroll, chart full width |
| `profile-stage` | BankFAB, 90 days: production and stage charts on the same dates |
| `profile-dark` | dark theme screenshot and axe |

Run the group with `drive.ts "profile-*"`. Handles: `back-to-clients`, `client-labels`, `profile-summary`, `service-cards`, `service-card` (`data-service`), `no-signals`, `volume-chart`, `volume-chart-plot`, `chart-tooltip`, `services-table`, `service-row` (`data-service`), `view-failures`, `view-journey`, `client-no-traffic`, `client-not-found`, plus Level 1's `range-*` and `status-pill`.

## Gotchas
- Fixtures with `PP_TODAY=2026-12-16`, production: Level 1's `clients` and `clients-integration` fixtures, the `failures` fixture for 16 Nov to 15 Dec, 17 Sep to 15 Dec and 25 Nov to 6 Dec 2026, and `clients-lifetime`. Print keys with `scripts/fixture-sql.ts failures '{...}' --key` (parameters as in `lib/data/failures.ts`).
- The Failures result is too large for a chat reply: the BigQuery connector saves it to a file. Extract the one cell with `jq -r '.rows[0].f[2].v'` and save with `fixture-save.ts ... --cols day,service,client,failed,has_text,code,failure_code,iscore_error,ml_code,ml_value,n --text day,service,client,code,failure_code,ml_code,ml_value`.
- Stage fixtures: `clients-lifetime` with `{"environment":"stage"}` and `failures` with `"environment":"stage"` for the three ranges.
- "Last transaction ... ago" uses the real clock, so it changes between runs.
- The 90-day Failures result is over the 2 MB cache limit, so it is not cached (existing Failures behavior); each load reads the fixture again.
