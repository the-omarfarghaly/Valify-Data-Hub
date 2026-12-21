---
name: verify-product-pulse
description: Launch the Product Pulse Next.js web app (Valify Data Hub) locally on saved BigQuery fixtures, drive its pages in Playwright like a user, and save screenshots as evidence. Use to prove a UI or data change on /service-performance, /clients, /clients/[id] or /definitions works before calling it done.
---

# verify-product-pulse

Primary surface: the web UI. Harness: Playwright (installed in the cloud image, `require("playwright")`).
All helpers are in `scripts/`. Run them from the repository root.

## Fixtures (no credential needed)

Pages query BigQuery through `runQuery`. With `PP_FIXTURE_DIR` set and a non-production build, it reads
`<dir>/<key>.json` instead (`lib/bigquery/fixtures.ts`). A missing file throws, so the page shows its
error state and the log says `No local fixture ... <key>.json`.

1. Print the query for the parameters the page will use (the page logs the key it asked for):
   `npx tsx --conditions=react-server scripts/fixture-sql.ts clients '{"environment":"production","start_date":"2026-11-16","end_date":"2026-12-15","tier_start":"2026-09-16","tier_end":"2026-12-15","tz":"Africa/Cairo"}'`
   Names: `clients`, `clients-integration`, `service-performance`. Add `--key` for the key only.
2. Run it read-only in BigQuery wrapped as `SELECT TO_JSON_STRING(ARRAY_AGG(r)) FROM (<query>) r`.
3. Save: `npx tsx scripts/fixture-save.ts fixtures <key> <result.json>`.

`fixtures/` is git-ignored: it holds real client names. Never commit it.

## Launch

`.claude/skills/verify-product-pulse/scripts/launch.sh 3100`

- Runs `npx next dev -p 3100` in its own session with `PP_FIXTURE_DIR=./fixtures`.
- Ready signal: `READY http://localhost:3100 ...`, printed only once `/service-performance` returns HTML with an `<h1>`.
- Sign-in is skipped as `PP_DEV_USER` (default `verify@valify.me:super`). Set `PP_DEV_USER=name@valify.me:viewer` to check what a viewer sees (no Refresh, no Settings). Ignored in production builds. `/settings` also needs `DATABASE_URL` (a local Postgres is enough; run `npm run db:migrate` first).
- Pin "today" on every page with `PP_TODAY=YYYY-MM-DD` (dev only, in `todayCairo`), so default ranges match saved fixtures after Cairo midnight.
- One instance per checkout: two dev servers share `.next/cache`. The script refuses if another `next dev` is running, and clears the data cache (`.next/cache/fetch-cache`) so results come from this run's fixtures.

## Doctor (read-only)

`.claude/skills/verify-product-pulse/scripts/doctor.sh 3100` checks the process, that the port is served by
this run, that a page answers 200, the fixture folder, and missing-fixture messages in the log. Run it first
whenever anything looks off.

## Drive

`npx tsx .claude/skills/verify-product-pulse/scripts/drive.ts <journey|all> --port 3100 [--out dir]`

Journeys are listed in `features/README.md`. They use roles, labels, `data-testid` and routes only.

## Evidence

Screenshots go to `--out` (default `.verify/evidence/`, git-ignored). Server log: `.verify/<port>.log`.
Every check prints `PASS` or `FAIL`; the script exits 1 on any failure.

## Cleanup

`.claude/skills/verify-product-pulse/scripts/cleanup.sh 3100` stops only the process group this run
started (pid file in `.verify/`). It never kills by name and keeps logs and evidence. Run it after every
attempt, also failed ones.
