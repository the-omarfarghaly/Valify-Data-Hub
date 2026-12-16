# Clients Portfolio: plan

Small tasks in order. Each ends with tests passing, then a commit.

| # | Phase | Task | Status |
|---|---|---|---|
| 1 | 0 | Baseline, spec, plan, decisions | Done |
| 2 | 0 | Test-only fixture source for `runQuery` (dev only), fixture script | |
| 3 | 0 | Verify skill `verify-product-pulse`, proved on an existing page | |
| 4 | 1 | Data discovery in BigQuery, `DATA.md` | |
| 5 | 2 | `clients.config.ts`, range parsing and URL (tests first) | |
| 6 | 2 | Client grouping (account names to clients) and tiers (tests first) | |
| 7 | 2 | Signals and status (tests first) | |
| 8 | 2 | Portfolio builder: clients, services, summary, attention ranking (tests first) | |
| 9 | 2 | SQL and data function `lib/data/clients.ts`; run the SQL in BigQuery, save fixtures | |
| 10 | 3 | `DESIGN.md` | |
| 11 | 4 | Header: PulseHeader options, DateRangeControl, environment, ClientSearch | |
| 12 | 4 | SummaryLine (with the rolling numbers) | |
| 13 | 4 | AttentionCards | |
| 14 | 4 | ClientsTable, ServicesCell, StatusPill, importance filter, sort, pages | |
| 15 | 4 | States: loading, error, empty, no match | |
| 16 | 4 | `/clients/[clientId]` stub | |
| 17 | 4 | `/definitions` page | |
| 18 | 4 | Verify skill feature map for Clients Portfolio, end-to-end script | |
| 19 | 5 | Audit and polish rounds, screenshots | |
| 20 | 5 | Diff review, report, push, pull request | |
