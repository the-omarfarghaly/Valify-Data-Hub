# Journey page: decision log

Decisions taken while building, without asking. Each one says how to reverse it and what a human should check.
Pre-made decisions D-01 to D-08 come from the build prompt; they are recorded here with the evidence found.

---

## D-00 Base branch

- **Question:** Which branch does the Journey work start from? There is no `main`.
- **Options:** `claude/zen-curie-ygc18s` (Failures merged, no spec); `claude/cool-brown-i9tdzj` (adds the iteration 2 handover, no spec); `claude/upbeat-darwin-uual8y` (Journey spec, handover section 12, Failures page).
- **Evidence:** `git log` and `git ls-tree` on 2026-12-03. Only `upbeat-darwin` holds `docs/Journey_Data_Spec.md`. Both `upbeat-darwin` and `cool-brown` sit on `4744f44` (Failures merged). `cool-brown` adds one commit (`83b1eca`, handover only).
- **Choice:** base on `claude/upbeat-darwin-uual8y` and merge `claude/cool-brown-i9tdzj` so the iteration 2 handover is included. One conflict in the handover history table, resolved by keeping both sets of rows. Work branch: `claude/inspiring-hamilton-5bach1` (the session branch, as instructed by the owner for this scheduled run).
- **Reverse:** rebase the Journey commits onto another branch; nothing else depends on the merge.
- **Human check:** confirm which branch is the integration branch for the pull request.

---

## D-01 Four outcomes (pre-made)

- **Question:** How is each session counted?
- **Options:** the spec's four session states as stored; the prompt's four outcomes.
- **Evidence:** spec 3.2 to 3.4. `public_bundlesession` has no "abandoned" value. Only 30 of 1,529,219 started sessions had a call more than 10 minutes after creation.
- **Choice:** Not started (no call), Passed (complete-success), Failed (complete, not success), Stopped before finishing (started, not complete). Sessions with a call in the 10 minutes before the snapshot query ran are "still open" and kept out of the four, in a footnote. The snapshot of 2026-11-29 has 0 such sessions, because its last full week ends 4 days before the query ran.
- **Reverse:** `lib/journey/classify.ts:13` (`outcomeOf`).
- **Human check:** that "Stopped before finishing" is the right label for "ended, not complete".

## D-02 Bundle that never completes (pre-made)

- **Question:** How is the bundle the prompt names excluded?
- **Options:** by its name in code; by a data rule.
- **Evidence:** in production that bundle had 127,876 sessions in the 12 snapshot weeks and none marked complete. A name in code would commit a client name.
- **Choice:** data rule. A bundle with at least 100 started sessions and none ever marked complete is left out, with the footnote "1 bundle excluded: it is never marked complete (<n> sessions)". In production the rule selects exactly that one bundle (`b08`). In stage it selects one test bundle (830 sessions).
- **Reverse:** `config/journey.ts:16` (`neverCompleteMinStarted`) and `lib/journey/build.ts:273`.
- **Human check:** that no real bundle that completes rarely is caught by the rule in a future snapshot (the footnote names the count each week).

## D-03 Prefix products (pre-made)

- **Choice:** a product whose service list is the start of a longer product of the same bundle shows "May be an early stop. Not confirmed" (spec 5.2). The flag is `prefix` on each row of the snapshot.
- **Evidence:** spec 5.2 marks Client K `ocr`, Client J `ocr` and `liveness_detection`, Client H `ocr`. The snapshot finds the same flags.
- **Reverse:** `lib/journey/classify.ts:153` (`findProducts`, the `prefix` field).
- **Human check:** Product confirms whether any of these short lists is a planned product.

## D-04 Thresholds (pre-made)

- **Choice:** Worse or Better when the passed share moves by 2 points or more; "Can't compare" below 100 sessions in either period; the snapshot is called old after 14 days. Stored under `journeyThresholds`, separate from the other pages.
- **Reverse:** `config/thresholds.ts:82`.
- **Human check:** whether 2 points suits small clients, where 2 points can be a handful of sessions.

## D-05 Client names (pre-made)

- **Question:** Real names or masked names?
- **Evidence:** the Failures page shows `organization_name` as stored (HANDOVER: "Client names are shown as stored (owner decision, 2026-11-30)").
- **Choice:** the page shows real names when it can load them at runtime, and "Client 03" style labels otherwise. Names are never committed. The snapshot uses keys (`c01`, `b01`, ranked by sessions). The names file (`data/journey/names.local.json`) and the D1 bundle list (`data/journey/product-bundles.local.json`) are git-ignored; on Vercel the names come from the `JOURNEY_NAMES` environment variable. A test (`tests/journey-no-pii.test.ts`) fails if any real name, hashed device ID, session ID or credential appears in committed Journey data.
- **Reverse:** `lib/data/journey.ts` (names loader).
- **Human check:** add `JOURNEY_NAMES` to the Vercel project (this build did not change Vercel settings).

## D-06 Default period (pre-made)

- **Choice:** the last 4 full weeks (Monday to Sunday, Cairo time) against the 4 weeks before. With the 2026-11-29 snapshot: 2026-11-02 to 2026-11-29 against 2026-10-05 to 2026-11-01.
- **Reverse:** `lib/journey/period.ts`.

## D-07 Snapshot provider (pre-made)

- **Choice:** the page reads `data/journey/snapshot-<date>.json`. `JOURNEY_SOURCE=summary` switches to the summary tables once they exist. The page then never reads `meta_data` or `ml_errors`.
- **Evidence:** the summary tables (spec 6.4) are not created. One snapshot refresh costs 44.76 GB (see `BQ-LOG.md`), far above the 5 GiB page cap, so the page cannot run these queries itself.
- **Reverse:** `JOURNEY_SOURCE` environment variable; `lib/data/journey.ts`.
- **Human check:** who runs the snapshot script each week until the tables exist.

## D-08 Design tool (pre-made)

- **Choice:** recorded in `design/journey/DESIGN.md`.

## D-09 Where sessions with no product go

- **Question:** In a bundle split into products, which product does a session belong to when its service list fits none, or when it made no call?
- **Options:** drop them; give them to the largest product; separate rows.
- **Evidence:** a session with no call has no service list, so no product. Dropping would hide sessions.
- **Choice:** two extra rows per such bundle: "Other service orders" (started, fits no product, or an early stop that fits more than one) and "No service called" (not started). Every session stays counted once. A bundle with one expected order puts all its sessions in its one row.
- **Reverse:** `lib/journey/classify.ts:177` (`matchProduct`) and `lib/journey/build.ts:334`.
- **Human check:** whether "Other service orders" should be broken down further.

## D-10 Weeks used to find expected orders and products

- **Choice:** the latest 4 full weeks of the snapshot (2026-11-02 to 2026-11-29). They are close to the spec window, so the snapshot finds the same orders and products as the spec.
- **Reverse:** `config/journey.ts:11`.

## D-11 Which bundles are split into products (D1)

- **Question:** Spec rule 5.2 (5% of complete-success sessions) applied to every bundle splits 33 of 48 production bundles, including Client G, which spec 5.1 treats as one expected order.
- **Options:** the 5% rule for every bundle; only the bundles that Product decision D1 names (Clients K, J and H).
- **Evidence:** spec section 2, D1: "Bundles running several products (Clients K, J, H)". Spec Q14 ran on those four bundles only. Applied to them, the rule gives exactly the products in spec 5.2. Most of the other "splits" are API bundles where each session calls one service.
- **Choice:** only the bundles D1 names. Their real names are in the git-ignored `data/journey/product-bundles.local.json`; the snapshot script stops if the file is missing. Every other bundle gets one expected order (spec 5.1). A bundle with no order of 2 or more services is a single-step product when it only ever calls one service, and shows "No expected order" otherwise (20 such rows in production).
- **Reverse:** `lib/journey/build.ts:284` and `lib/journey/classify.ts:179` (`singleProduct`).
- **Human check:** Product confirms the D1 list, and whether other bundles should be split.

## D-12 Snapshot length and week boundaries

- **Choice:** 12 full weeks, Monday to Sunday in Cairo time (2026-09-07 to 2026-11-29). The partial week of 2026-11-30 is left out. 12 weeks cover the default comparison (8 weeks) and the weekly trend tab.
- **Reverse:** `scripts/journey-snapshot.ts` (`--first-monday`, default 12 weeks before `--through`).

## D-13 What follows a stop after OCR (T1)

- **Choice:** measured exactly as spec Q15: from the end of the last OCR call to the first call of the next session with a call, same organization and same hashed device. A first version used the call start and counted next sessions with no call; it did not reconcile and was replaced (`BQ-LOG.md`, query 6 and 7).
- **Evidence:** all T1 rows for Clients G and H match the spec, with one extra session with SDK logs per client (`RECONCILIATION.md`).
- **Reverse:** `sql/journey/snapshot_ocrstop.sql`.

## D-14 "Came back within 7 days"

- **Choice:** only sessions with a full 7 days of data after them count (spec 3.6). Devices with more than 20 sessions within 15 days either side are counted and shown as context, not removed (spec D6).
- **Reverse:** `sql/journey/snapshot_app.sql` (`back` section).

## D-15 How queries ran

- **Choice:** through the BigQuery connector, because the `bq` CLI had no credential in the build session. The snapshot script has a `--from-raw` mode that builds from those saved results, and a normal mode that runs the same SQL with the app credential and the same byte limits.
- **Human check:** run `npx tsx scripts/journey-snapshot.ts --through <Sunday>` once with the app credential to confirm the two modes give the same file.

## D-16 Shape of the summary tables

- **Question:** Spec 6.4 sketches one row per session and one per call. What should the tables hold?
- **Options:** one row per session and call (spec sketch); the grouped weekly rows the snapshot queries already return.
- **Evidence:** the page only needs weekly counts. Rows per session would store session IDs and device hashes, and the page would scan them on every read. Grouped rows are a few MB for 12 weeks.
- **Choice:** grouped weekly rows in four tables (`sql/journey/summary_create.sql`), filled by the snapshot queries themselves (`sql/journey/summary_refresh.md`), read by `sql/journey/summary_read.sql`. The summary provider feeds them to the same builder as the snapshot, so both sources give the same page. The names `journey_session_weekly` and `journey_call_weekly` are kept; two tables are added for app data and the bundle to client map.
- **Reverse:** `lib/data/journey.ts` (`summaryProvider`) and the three SQL files.
- **Human check:** Engineering confirms the dataset name and the service account before the tables are created. A weekly refresh scans about 44.8 GB, more than the spec's estimate of 30.7 GB, because it also reads SDK actions for screens and exits.

## D-17 End reason labels for failed calls

- **Question:** The prompt gives "System error (code <code>)" and "System error, no code" for failed calls (spec class 1 and 2).
- **Evidence:** class 1 holds every failed call with a code, and many codes are not system errors. In the Failures page's mapping (`config/error-categories.ts`), code 4002 is "Text on the document could not be detected" (user capture) and others are client integration or legitimate declines. The handover copy rule says a code is always shown with its reason.
- **Choice:** "Call failed (code <code>: <stored reason>)" and "Call failed, no code". The other labels are as the prompt gives them.
- **Reverse:** `lib/journey/view.ts` (`reasonLabel`).
- **Human check:** Product confirms the wording.

## D-18 Test hooks for the states

- **Question:** the real snapshot has no empty period and no failure, so the empty, error and old-snapshot states cannot be shown from real data.
- **Options:** mock the page in unit tests only; add two read-only environment variables used by the end-to-end checks.
- **Evidence:** axe-core must run on every state in a real browser (prompt, acceptance criteria).
- **Choice:** `JOURNEY_DATA_DIR` (where the snapshot is read from) and `JOURNEY_TODAY` (the date used for the 14-day age check). `scripts/journey-e2e.ts` writes a small synthetic snapshot (made-up counts, labelled as such in the script) to a temp folder for the empty state. The error state uses `JOURNEY_SOURCE=summary` with no credential. Neither variable is set on Vercel.
- **Reverse:** `lib/data/journey.ts` (`DATA_DIR`, `journeyToday`).
- **Human check:** confirm neither variable is set in the Vercel project.

## D-19 Four font sizes

- **Question:** the prompt allows at most 4 font sizes; the shared header and filter bar already use their own sizes.
- **Choice:** the rule is applied to the Journey content (`components/journey/journey.module.css`): 12, 14 and 20 px, plus the shared 18 px state title: 4 in all. The shared header and filter bar are unchanged, so every page keeps the same frame.
- **Reverse:** `components/journey/journey.module.css`.
- **Human check:** Design confirms the reading.

## D-20 One attention color

- **Question:** one attention color, while the system's status pills use green for Better and red for Worse.
- **Choice:** red (`--st-red-fg`) is the only color used to draw the eye (the Worse change, the step most sessions that did not pass never reached). After design review round 1 (finding I7), the Better pill is neutral like Stable; its up icon and label carry the meaning.
- **Reverse:** `components/journey/journey.module.css` (`.attention`, `.barHot`); `components/journey/JourneyTable.tsx`.
- **Human check:** Design confirms a neutral Better pill reads well in the weekly review.

## D-21 Live refresh from BigQuery (owner decision, 2026-12-05)

- **Question:** the owner asked for the data to refresh automatically each week on their account, and for Refresh to query BigQuery at once.
- **Options:** weekly run with a live Refresh button; weekly run only; live button only. Asked on 2026-12-05; the owner chose the weekly run with a live button.
- **Evidence:** one full run scans about 44.8 GB (`BQ-LOG.md`), over the 5 GB cap of the Service Performance queries. The snapshot is about 1.4 MB, under the 2 MB limit of one Vercel data cache entry.
- **Choice:** `JOURNEY_SOURCE=live`. The app runs the four snapshot queries with the existing Vercel credential (`GOOGLE_SERVICE_ACCOUNT_KEY`), after dry runs that refuse a query over 20 GB or a run over 80 GB. The result is cached per week under its own tag (`journey-live`), so the Service Performance refresh and browser reloads do not run it. "Refresh now" clears that tag and runs the queries again (about 44.8 GB per click). A Vercel cron (`vercel.json`, Mondays 04:00 UTC) loads the new week so readers do not wait. Real names come from the same query, so `JOURNEY_NAMES` is not needed with this source. If the run fails, the page shows the committed snapshot with a notice. With this source the page reads `meta_data` (through the app query), which the build prompt had excluded; the owner's request supersedes it.
- **Reverse:** unset `JOURNEY_SOURCE` (back to the committed snapshot); `lib/data/journey.ts` (`loadLive`, `getJourney`), `app/journey/actions.ts`, `components/journey/JourneyRefresh.tsx`, `app/api/journey/warm/route.ts`, `vercel.json`.
- **Human check:** the queries finish within the Vercel function time limit of the plan (pages set `maxDuration = 300`); watch the first Monday run in the Vercel logs ("Journey live refresh through ...: N GB billed").

## D-22 Client names in existing docs (owner decision, 2026-12-05)

- **Choice:** client names already in `HANDOVER.md`, `docs/bigquery-kb.md` and `docs/error-codes.md` stay as they are. The page and snapshot keep masking (D-05).

## D-23 Real client names on the page (owner decision, 2026-12-05)

- **Question:** the page showed "Client 04" labels because no names reached production.
- **Choice:** the owner asked for names to be shown freely. `data/journey/names.json` (key to real name) and `data/journey/product-bundles.json` (D-11 list) are committed. The snapshot itself still holds keys only; names are joined at runtime. This replaces the git-ignored `*.local.json` files and the "never commit real client names" rule of the build prompt. `tests/journey-no-pii.test.ts` still checks every committed file for device IDs, session IDs and credentials, and every file other than these two for names.
- **Reverse:** delete the two files (git history keeps them); `lib/data/journey.ts` (`getJourneyNames`, `productBundlesFromEnv`).

## D-24 Live source on by default in production

- **Choice:** with `JOURNEY_SOURCE` unset, the Vercel production deployment uses the live source (D-21); previews, local runs and tests use the committed snapshot, so previews never run the 44.8 GB queries. No Vercel setting is needed. The snapshot SQL files now ship with the pages and the cron route (`next.config.ts`); before this, a live run on Vercel would have failed and fallen back.
- **Reverse:** set `JOURNEY_SOURCE=snapshot` on Vercel; `journeySourceId` in `lib/data/journey.ts`.

## D-25 Data source names and note (owner feedback, 2026-12-05)

- **Question:** "App + server" and "Server only" were not understood.
- **Choice:** "SDK + API" (uses our Android or iOS SDK: we see API calls and what happened on screen) and "API only" (calls our API directly: we see only API calls). An "i" note explains both next to the Data source filter and the table column. Wording in `lib/journey/copy.ts`.
- **Reverse:** `lib/journey/copy.ts`, `lib/journey/period.ts` (`SOURCE_OPTIONS`).

## D-26 Service flow first (owner feedback, 2026-12-05)

- **Question:** for clients with several flows or no single order, it was unclear what Passed covers and which services sessions used; the opened row did not show the flow it talked about.
- **Choice:** the snapshot now keeps, per row and week, the service orders sessions took (services in the order first called) with sessions and passed for each (`RowWeek.orders`). The opened row and the full report start with "Service flow": the expected flow as numbered steps (when there is one), a sentence on what Passed covers, and a table of the orders seen in the period with sessions and passed share (top 6 on the row, top 15 in the report, the rest summed). The stop sentence names the step number ("after step 2 of 3"). The 2026-11-29 snapshot was rebuilt from the saved query results: every other number is unchanged (checked), and each row's orders add up to its sessions and passed.
- **Reverse:** `components/journey/ServiceFlow.tsx`; `lib/journey/build.ts` (`orders`); `lib/journey/view.ts` (`ordersFor`).
