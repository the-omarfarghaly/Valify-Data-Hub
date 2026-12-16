# Product Pulse: agent notes

Read `CONTEXT.md` and `docs/bigquery-kb.md` first. `HANDOVER.md` is the full guide.

## Commands
- Tests: `npm test` (Vitest). Types: `npx tsc --noEmit`. Lint: `npm run lint`.
- Always also run `npm run build`: it applies Next.js lint rules that `npm run lint` misses (for example `<a>` to an internal page must be `<Link>`).

## Checking pages without a BigQuery credential
- Use the verify skill: `.claude/skills/verify-product-pulse/SKILL.md` (launch, doctor, drive, cleanup).
- `PP_FIXTURE_DIR` makes `runQuery` read saved results; `PP_TODAY` pins today on every page. Both are ignored in production builds.
- `fixtures/` holds raw query results and is git-ignored. Client names are shown as stored, also in screenshots (owner decision).

## Landmines
- `window.history.replaceState` must get `null` as its state, or Next.js does not update `useSearchParams`.
- BigQuery tables are not partitioned: every query scans whole columns (about 2 GB for the transaction table). Read-only SELECT only, 5 GiB cap.
- Stop the verify server before `npm run build`: the build rewrites `.next` and breaks a running dev server.
