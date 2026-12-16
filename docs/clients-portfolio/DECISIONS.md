# Clients Portfolio: decisions

Choices made while building without the owner present. Each says what was chosen, why, and how to reverse it.

## C-01 Branch and pull request base
- **Choice:** branch `feature/clients-portfolio` from `claude/zen-curie-ygc18s`, the repository's default branch. There is no `main`, so the pull request targets the default branch. Nothing is merged or deployed.

## C-02 Client identity: one client can have several account names
- **Evidence (BigQuery, 2026-12-16):** `public_transaction` has no organization ID, only `organization_name`. In production since 2026-06-01 there are 62 names, 61 after ignoring case. Four clients moved to a new account name on a single day, with the same or overlapping services: `Klivvr` to `klivvr-CF` (2026-11-10), `Raya` to `RayaCorp-CF` (2026-11-18), `Menthum` to `menthum` (2026-09-08), `Wilzy_live_bundle` to `wilzy` (2026-10-24 to 25).
- **Choice:** names are grouped by lower case and trimmed text, plus an explicit list of confirmed hand-overs in `lib/clients/client-accounts.ts`. Without it, each of these clients would show as "No traffic" on the old name and "New" on the new one, a false alarm. The display name is the shared part of the account names (Klivvr, Raya, Menthum, Wilzy). The client page lists the account names it includes.
- **Not grouped:** `Nawy`, `Nawy Partners`, `Nawy Now Live Bundle`, and `valify`, `Valify Product` run at the same time with different services, so they may be separate products or accounts. Kept separate. **Owner check:** should these be one client each?
- **Reverse:** edit `lib/clients/client-accounts.ts`.

## C-03 Client ID in links
- **Choice:** the ID is a slug of the grouped name (`klivvr`, `nawy-partners`). Search matches the name, the ID and every account name.

## C-04 API or SDK
- **Evidence:** `public_transaction` has no API or SDK field. SDK use is confirmed by `public_sdkeventlog` joined to `public_bundlesession` on `bundle_session_id` (KB section 2). 25 production clients had SDK runs from 2026-09-16 to 2026-12-15.
- **Choice:** "SDK + API" when the client had at least one SDK run in the last 90 complete days, otherwise "API only" (labels from the Journey page, D-25). Measured over the same fixed 90-day window as importance, so one cached query serves every date range.
- **Limit:** SDK logs start on 2024-07-28.
