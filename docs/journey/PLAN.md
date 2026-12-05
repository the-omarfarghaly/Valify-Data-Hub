# Journey page: plan

Small tasks in order. Each ends with a test and real evidence, then a commit.

| # | Task | Status |
|---|---|---|
| 1 | Base branch chosen, clean start checked, Vitest and `npm test` added | Done |
| 2 | Spec, plan and decision log written | Done |
| 3 | Classification functions (outcome, end reason, retry, expected order, product matching) with unit tests | Done |
| 4 | Snapshot SQL (server and app), BigQuery runs with byte log | Done |
| 5 | Snapshot script: rows to masked snapshot JSON; names file kept out of git | Done |
| 6 | Reconciliation against spec numbers | Done (not-started +0.73% open, see RECONCILIATION.md) |
| 7 | Data layer `lib/data/journey.ts`: provider interface, snapshot provider, summary tables provider, env switch | Done |
| 8 | Summary table SQL in `sql/journey/` (not run) | Done |
| 9 | Design in code, design review by a fresh subagent, `design/journey/DESIGN.md` | Done |
| 10 | Level 0: header, filters, summary sentence, client table | Done |
| 11 | Data source badge with tooltip and popover | Done |
| 12 | Level 1: opened row | Done |
| 13 | Level 2: full report page with five tabs | Done |
| 14 | States | Done |
| 15 | Accessibility checks (axe-core per state, keyboard) | Done |
| 16 | Copy scan test and committed-data check | Done |
| 17 | End-to-end smoke test with Playwright on the snapshot provider | Done |
| 18 | Review rounds and docs updates | Done |
| 19 | Push and open a draft pull request | Done (draft pull request) |
