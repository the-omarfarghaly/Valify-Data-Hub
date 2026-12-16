# Service Performance (`/service-performance`)

## Sub-features
Environment and period filters (shared `Filters`), summary cards, sortable table, Refresh now.

## How to get to it (user POV)
Open `/service-performance`, or `/` (redirects there). Pick a period, click a column heading to sort.

## Driving it with Playwright
- Heading: `getByRole("heading", { level: 1, name: "Service health" })`.
- Sort: `getByRole("button", { name: /^Calls/ })`; the URL gains `sort=calls`.
- Journey `service-performance` uses `?period=custom&from=2026-11-16&to=2026-12-15` (fixture `358815bb7df60557`).

## Gotchas
- Rows animate in; wait about one second before a screenshot, or rows look faded.
- The Next.js dev badge ("N") shows at the bottom left in dev screenshots.
- Without the fixture for the range, the page shows its error state ("Try again").
