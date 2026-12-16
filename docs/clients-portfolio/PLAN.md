# Clients Portfolio: plan

Small tasks in order. Each ends with tests passing, then a commit.

| # | Phase | Task | Status |
|---|---|---|---|
| 1 | 0 | Baseline, spec, plan, decisions | Done |
| 2 | 0 | Test-only fixture source for `runQuery` (dev only), fixture script | Done |
| 3 | 0 | Verify skill `verify-product-pulse`, proved on an existing page | Done |
| 4 | 1 | Data discovery in BigQuery, `DATA.md` | Done |
| 5 | 2 | `clients.config.ts`, range parsing and URL (tests first) | Done |
| 6 | 2 | Client grouping (account names to clients) and tiers (tests first) | Done |
| 7 | 2 | Signals and status (tests first) | Done |
| 8 | 2 | Portfolio builder: clients, services, summary, attention ranking (tests first) | Done |
| 9 | 2 | SQL and data function `lib/data/clients.ts`; run the SQL in BigQuery, save fixtures | Done |
| 10 | 3 | `DESIGN.md` | Done |
| 11 | 4 | Header: PulseHeader options, DateRangeControl, environment, ClientSearch | Done |
| 12 | 4 | SummaryLine (with the rolling numbers) | Done |
| 13 | 4 | AttentionCards | Done |
| 14 | 4 | ClientsTable, ServicesCell, StatusPill, importance filter, sort, pages | Done |
| 15 | 4 | States: loading, error, empty, no match | Done |
| 16 | 4 | `/clients/[clientId]` stub | Done |
| 17 | 4 | `/definitions` page | Done |
| 18 | 4 | Verify skill feature map for Clients Portfolio, end-to-end script | Done |
| 19 | 5 | Audit and polish rounds, screenshots | Done (1 round of fixes; round 2 found nothing new to fix) |
| 20 | 5 | Diff review, report, push, pull request | In progress |
