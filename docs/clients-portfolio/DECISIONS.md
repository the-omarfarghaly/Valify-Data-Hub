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
- **Update (same day):** a systematic check found two more hand-overs, added to the list: `Lucky_live_bundle` to `Lucky-CF` (2026-12-01) and `premium_card_live_bundle` to `premiumcard` (2026-10-19 to 21). premiumcard keeps its stored name, so no spelling is invented.

## C-05 Who is listed, and when a client counts as active
- **Choice:** the table lists every client with calls in the selected range or the previous one, so a client that stopped still appears (as "No traffic for N days"). "Active clients" in the summary counts clients with calls in the selected range. Clients with calls only in the importance window count toward importance shares but are not listed.

## C-06 Success rate drop needs 100 calls in the selected range too
- **Choice:** the rule from the prompt needs 100 calls in the previous period. The success rate is also not judged with fewer than 100 calls in the selected range, the same rule Service Performance uses, so 3 calls with 1 failure is not called a drop.
- **Reverse:** `qualityDrop` in `lib/clients/signals.ts`.

## C-07 One reason per client
- **Choice:** a client can have several signals. Cards and the status tooltip show the strongest (At risk before Declining; among equals: no traffic, then volume, then success rate). Signals keep their order in `SIGNALS`.

## C-08 Importance window and integration window
- **Choice:** both use the last 90 complete Cairo days ending yesterday, whatever range is selected. For a custom range in the past, importance still reflects the last 90 days.

## C-09 Percent format
- **Choice:** the prompt's rule "no decimals unless under 10" wins over its example "+6%": 6.2 shows as "+6.2%", exactly 6 as "+6%".

## C-10 Local fixture source and "today" pin
- **Choice:** `PP_FIXTURE_DIR` makes `runQuery` read saved results, and `PP_TODAY` pins today for the Clients pages. Both are ignored in production builds (tested). This replaces the temporary patch described in HANDOVER 8.3. Fixtures hold real client names and are git-ignored.
