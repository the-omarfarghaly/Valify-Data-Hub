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

## C-11 Card status dot and the "never color alone" rule
- **Conflict:** the prompt allows only name, dot and sentence on a card; the project rule says status is never color alone.
- **Choice:** the dot's shape differs (At risk: filled dot; Declining: ring) and it carries hidden text with the status word for screen readers. The sentence states the change in words.

## C-12 "+N more" expands without a height animation
- **Conflict:** the prompt asks for a 150 ms height and opacity transition; the motion skill's hard rule bans animating height.
- **Choice:** the row grows at once and the revealed names fade in with a 4 px rise over 150 ms (transform and opacity only).

## C-13 Client links to Failures and Journey
- **Failures** supports a client: `/failures?tab=clients&client=<account name>` with the same environment and dates. A client with several account names links with the account that has the most calls in the range.
- **Journey** has no client filter (its URL takes env, source, open, period, from, to), so the client page links to `/journey` plainly.

## C-14 Header frame
- **Choice:** the shared header gets two optional props: no lead line and no decorative artwork. The Clients pages use both, to meet "no subtitle" and "nothing decorative". The nav stays. Other pages are unchanged.

## C-15 Data freshness line
- **Choice:** "Updated ... (Cairo time)" and "Refresh now" sit in one small muted line under the table, after the four blocks. The project's caching rule needs the refresh; placing it last keeps it out of the way.

## C-16 No volume change for "Not enough data"
- **Evidence:** in the default view, one client had 3 calls before and 14,408 now, shown as "+480167%".
- **Choice:** the change under Volume is hidden for New (as the prompt says) and also for Not enough data, whose earlier volume is too small to compare. Both show the volume only.

## C-17 Service names stay as stored
- **Audit finding:** names such as `egy_nid_transliteration` are internal identifiers that someone outside the Product team may not understand.
- **Choice:** kept as stored, as on Service health. No confirmed plain-English name list exists in BigQuery or the repository, and inventing labels would be guessing. **Owner check:** provide display names per service if wanted; they would live in one config file.

## C-18 Shared navigation keeps its teal active tab
- **Choice:** the Clients page uses color only for status. The shared header's active nav tab (teal) and the focus ring are site-wide, so they were left unchanged.

## C-19 Client names in screenshots (owner, 2026-12-16)
- **Choice:** screenshots show client names as stored, like the page itself. The masking option was removed from the verify skill. Raw fixtures stay git-ignored.

## Owner answers (2026-12-16)
- **C-02, Nawy and Valify accounts:** keep them as separate clients. No change needed.
- **C-17, service display names:** yes. The Clients pages now show the display names the Journey page already used, moved to one shared list in `config/services.ts` (Client Profile decision P-13).

## Round 3 (owner requests, 2026-12-17)

### U-01 Churned: no calls for 60 days or more
- **Market:** no industry standard. Closest published rules: Zapier counts a user churned after 28 days with no successful use following earlier activity; Amplitude describes 30-day windows; Stripe says each business must define its own.
- **Valify data (production, 2024-01-01 to 2026-12-16, account names in lower case):** of clients quiet for 30 days or more, about half came back (28 spells ended in a return, 33 clients still quiet); at 60 days about a third (13 against 29); at 90 days about a fifth (7 against 26). 30 days would mislabel about half; 60 marks clients that mostly do not return.
- **Choice:** `churnDays: 60` in `clients.config.ts`. Churned is a status of its own (red, clock icon) and counts under "need attention". Clients whose last call (all time, grouped across account names) was 60 to 365 days before the end of the range are listed even with no calls in either period (`churnLookbackDays: 365`). Applies to clients, not to single services (those keep "Service stopped").
- **Data:** the lifetime query now feeds the Clients Portfolio too (shared cache with the Client Profile, about 1.7 GB per uncached run).
- **Note:** test accounts that stopped (for example `Android_Testing`) are counted like any client.

### U-02 Rank
- A first column, small and muted: rank by volume in the selected range among all clients (1 is the largest). Fixed per client, so it stays the same while searching or filtering. Header note explains it.

### U-03 Service filter
- A "Services" button next to the importance filter opens a list of checkboxes (a popover: nothing on the page moves) with each service's display name and how many clients use it. A client shows when it used any selected service in the range. Kept in the URL (`?services=a,b`). Escape or a click outside closes it.

### U-04 Summary banner
- The summary line became a banner card: three large numbers (30 px, the H1 size, so still three text sizes) with labels: active clients; need attention, with "of which N churned"; share of volume from the top 5 clients, with a thin neutral bar. "Need attention" and "of which N churned" filter the list. Motion (motion and transitions skills): the three stats fade in 30 ms apart, digits roll, the bar scales (transform only, 300 ms) from its last value; reduced motion shows everything at once. Card stagger went from 40 to 30 ms per the transitions skill.

### U-05 Status note
- The Status column header has an "i" note listing every status and its rule, built from the same text as the Definitions page (`statusRuleText`).

### U-06 Colored summary cards (owner, 2026-12-17)
- **Request:** the three summary numbers should be more colored, after successful dashboard summary panels.
- **References:** Tremor's KPI card (a brand-color accent bar on one side, `decoration="top"`); Shopify Polaris (color on small indicators rather than whole surfaces; a warning color always with an icon).
- **Choice:** three separate cards, each with a 3 px top accent and a tinted icon chip: teal for active clients, amber (warning role) for need attention, purple for the top-5 share, whose bar also fills purple. "Of which N churned" is a small red badge with its dot. Numbers and labels stay neutral (WCAG AA checked with axe in light and dark). Dark mode has its own tints.
- **Rule change:** this relaxes "color only for status" (Level 1 design) for the summary banner only. Elsewhere color is still used only for status.

## Round 4 (owner request, 2026-12-17): production and stage together

### S-01 Linking production clients to their stage accounts
- **Evidence:** BigQuery has no shared organization ID (`INFORMATION_SCHEMA`: only `organization_name` in every table). Since 2025 there are 78 production and 618 stage account names.
- **Method:** names normalized (stage suffix `__12345`, "UAT", "live bundle", "CF", "test" and case removed), candidates generated, then every pair reviewed. The result is an explicit list, `STAGE_ACCOUNTS` in `lib/clients/client-accounts.ts` (41 production clients). BankFAB to FAB added as the owner named it; ABCBank to Bank ABC added (same words, production stopped Feb 2025, stage still used).
- **Left out (owner check):** Dahab Masr to Madinet_Masr_UAT (only "Masr" shared); Raya to RayaTrade and Rayashop (maybe other Raya companies); Safe live bundle to investinsafe; Sylndr to sylnder_UAT (spelling); Paymob's stage account is linked to Paymob_V1 only, not Paymob_V2.

### S-02 "Stage only" instead of churned
- **Choice:** a client with no production calls for 60 days or more (churned by U-01) whose linked stage accounts were used within those 60 days is "Stage only": amber, counted under need attention as "N stage only" in the banner (filters the list with `?show=stage`), not churned. Sentence: "No production calls for 62 days; stage calls until 16 Dec 2026". Stage use comes from the lifetime query run for stage (cached, about 1.7 GB per uncached run).
- **Default view on 2026-12-16:** BankFAB, Khazna and Rabbit_live_bundle are Stage only; churned went from 14 to 11.

### S-03 Production and stage charts on the client page
- The client page shows the production chart and, for clients with linked stage accounts, a stage chart under it on the same dates (titles "Production: daily transactions (N in this period)" and "Stage: ..."). Both also show when production had no calls in the period. Stage data reuses the Failures query run for stage (same cache as `/failures?env=stage`).

### S-04 Owner answers on the uncertain matches (2026-12-17)
- Paymob: the stage account "Paymob" counts for both Paymob_V1 and Paymob_V2; V1 and V2 stay separate clients.
- Sylndr to sylnder_UAT__32838: linked (same client, spelling differs).
- Safe live bundle to investinsafe__88624: linked.
- Raya to RayaTrade and Rayashop: kept separate, not linked.
- Dahab Masr to Madinet_Masr_UAT: not the same client, not linked.
