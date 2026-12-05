# Journey page: spec

## Goal

**Page question:** Where do sessions stop, and which clients are most affected?
**Decision it supports:** Which step to fix first, and for which client.
**Readers:** Valify Product and Tech teams, in a weekly review.

The page is a client list. Opening a row shows that client's journey under the row. Clients that use the Valify mobile SDK ("App + server") have richer data, and the page makes that visible.

Data definitions come only from `docs/Journey_Data_Spec.md`. Decisions taken while building are in `DECISIONS.md`.

## Acceptance criteria (definition of done)

1. `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npm test` all pass.
2. Unit tests cover outcome states, end-reason classes, retry rules, expected order and product matching.
3. Snapshot reconciles with the spec numbers (spec window 2026-11-02 to 2026-12-01) within 0.5%, or every difference is explained in the decision log.
4. Total BigQuery bytes for the task are logged and under 80 GB.
5. Level 0 shows only four elements: header, filters, one summary sentence, client table. The table has at most 7 columns.
6. Opening a row shows the Level 1 blocks, one row at a time, kept in the URL.
7. App + server and Server only clients are visibly different, with a tooltip and a popover that work by mouse, keyboard and touch.
8. The full report page has five tabs: Steps and reasons, Weekly trend, In the app, Came back, Sessions.
9. Every state is built and captured in screenshots, light and dark, at desktop and 1024 px width: loading, empty period, error with retry, Can't compare, no expected order, App + server client with no app data, snapshot older than 14 days.
10. axe-core reports no violations in any state.
11. No page text contains "users", "people", "funnel", "leak", "health", an em dash or an en dash (a test scans the copy file).
12. No real client name, device ID or secret is committed (a check exists).
13. Five-second test passed by a review subagent: from the first screen alone it names the worst client and the step where most sessions stop.
14. Docs updated: handover section 12, `docs/bigquery-kb.md`, `docs/design-gaps.md`, `design/journey/DESIGN.md`, `docs/journey/DECISIONS.md`.
