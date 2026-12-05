# Journey page: design

Page question: **Where do sessions stop, and which clients are most affected?**
Readers: Product and Tech teams, in a weekly review.

## Design tool (decision D-08)

Claude Design was not used. The available sync tool only syncs design systems; it cannot produce a new screen handoff. The page was designed in code with the existing system only: tokens (`styles/tokens.css`), Montserrat, the shared header and filter bar, status pills, and the empty, loading and error patterns of Service Performance. Differences and rules are listed in `docs/design-gaps.md` (Journey section).

## Structure

| Level | What the reader sees | Screenshot |
|---|---|---|
| 0 | Filters, one summary sentence, the client and product table (Worse first) | `screens/default.png` |
| 1 | An opened row: service flow (expected steps and the orders sessions took), how sessions ended, steps reached, why sessions ended, SDK facts, links | `screens/opened-app.png` |
| 2 | Full report, five tabs | `screens/report-*.png` |
| | Definitions | `screens/how-we-count.png` |

## Rules applied

- 8 px spacing grid. Text sizes inside the Journey content: 12, 14 and 20 px, plus the shared 18 px state title: 4 in all (D-19).
- One attention color, `--st-red-fg`: the Worse change and the first step most sessions that did not pass never reached (D-20). Better is a neutral pill with an up icon, like Stable.
- Worse rows are ranked by passed sessions lost ("About N fewer passed"), so the most affected client leads. Rows that cannot be compared show the reason, not a change value.
- Row opens with a 240 ms animation; none with reduced motion.
- Rows are buttons with `aria-expanded`; the sorted column has `aria-sort`; the opened row is kept in the URL (`?open=`).
- Data source badge ("SDK + API" or "API only"): tooltip on hover or focus, popover on click, tap, Enter or Space; Escape closes it. An "i" note next to the Data source filter and column explains both (D-25).
- Real client names are shown (D-23); screenshots after 2026-12-05 include them.
- Copy avoids the banned words and dashes; a Vitest test scans the source copy, and the end-to-end run scans the rendered text.

## States

All screenshots are light theme, 1440 px, masked labels, from `npm run e2e:journey -- --screens design/journey/screens`.

| State | Screenshot |
|---|---|
| Data (4 weeks, production) | `screens/default.png` |
| Stage | `screens/stage.png` |
| API only filter | `screens/server-only-filter.png` |
| Opened row, app and server | `screens/opened-app.png` |
| Opened row, app and server with no app data | `screens/opened-app-no-data.png` |
| Opened row, server only | `screens/opened-server.png` |
| Opened row, no expected order | `screens/opened-no-order.png` |
| Opened row, other service orders | `screens/opened-other.png` |
| Can't compare (no previous period) | `screens/cant-compare.png` |
| Empty period | `screens/empty.png` |
| Old snapshot (over 14 days) | `screens/stale.png` |
| Error, with Try again | `screens/error.png` |
| Full report tabs | `screens/report-steps.png`, `report-trend.png`, `report-app.png`, `report-back.png`, `report-sessions.png`, `report-server-app-tab.png` |

![Level 0](screens/default.png)
![Level 1](screens/opened-app.png)
![Empty](screens/empty.png)
![Error](screens/error.png)

## Checks

axe-core (WCAG 2.1 A and AA) runs on every state above, light and dark, at 1440 and 1024 px. Result of the last run: no violations. Review rounds: `REVIEW-1.md` onwards.
