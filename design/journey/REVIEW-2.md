# Journey page: design review, round 2

Reviewer: fresh eyes. Material: commit `f73b89c` (diff of `lib/journey/view.ts`, `components/journey/JourneyTable.tsx`, `components/journey/RowPanel.tsx`, `app/journey/error.tsx`, `app/journey/[client]/[product]/page.tsx`) and the current `design/journey/screens/*.png`.

Page question: "Where do sessions stop, and which clients are most affected?" Readers: Product and Tech, weekly review.

---

## Round 1 status

| # | Finding | Status | Evidence |
|---|---|---|---|
| C1 | Can't compare rows show a signed change and lead the Change sort | **Fixed** | `opened-app.png` bottom block and `cant-compare.png`: Change cell now reads "Fewer than 100 sessions" or "No earlier data" in muted 12 px, no delta. `sortRows` `change` comparator keeps `cant_compare` last in both directions (not multiplied by `sign`). See new finding N2 about the wording. |
| C2 | Passed 57% above a chart where 31% reached the last step | **Partly fixed** | `opened-app.png` (Client 07): a muted line now says Passed counts any order and Steps reached can be lower. It explains, but nothing reconciles the numbers: no "N passed sessions did not follow the expected order", no split Passed segment. "Followed the full path 43%" still sits next to "Passed 57%" with no bridge. |
| I1 | Sentence counts clients, table shows rows | **Fixed** | `default.png`: "5 of 29 clients that can be compared (6 of 41 client and product rows)" matches the six red pills. See N3 for the cost in length. |
| I2 | Most affected ranked by pts, not sessions lost | **Fixed** | `default.png`: Client 04 leads with "-13.3 pts / About 11,908 fewer passed"; `byStatus` sorts Worse by `lostPasses`. |
| I3 | "Where sessions stopped" shows steps reached; main answer never drawn | **Partly fixed** | Title is now "Steps reached, in order" and a bar is red in the main case. But the red mark lands on the wrong thing for the most common case: see N1. |
| I4 | "Stops most at" holds non-answers; step naming ambiguous | **Partly fixed** | Steps now read "After OCR" and "At the last step (Face match), did not pass"; non-answers are muted (`stopMuted`). Still: "Single-step product" instead of "At OCR" (`view.ts` line 206, e.g. Client 10, bundle 1 Liveness, a Worse row in `default.png`); "No expected order" repeats the product line word for word (Client 22). |
| I5 | Headline "where" answer lacks the not-confirmed caveat | **Fixed** | `default.png`: "before the first step (cause not confirmed), 71% ... At a step, it was after Liveness, 7%". See N4 for a wording slip in other periods. |
| I6 | Shares that add to more than 100%; 22,506 vs 22,507 | **Fixed** | `opened-app.png`: ">99% (13,251)" and "<1% (3)". Report: cards renamed "Sessions that called it" with a note that cards count any order and can be higher (`page.tsx`). |
| I7 | Green Better pill is a second attention color | **Fixed** | `opened-app.png`: Better is a neutral outline pill with an up arrow, same weight as Stable. |
| I8 | Error state drops header and navigation | **Fixed** | `error.png`: Product Pulse header, nav and page title sit above the error card. No data date, which is correct when the data failed to load. |

---

## New findings

### Critical

None.

### Important

**N1. The red bar points at a service when the cause is "no service was called".**
- **What:** For Client 07 (`opened-app.png`) most sessions that did not pass are "Not started (Cause not confirmed)", 13,251 sessions with no service called. The fix (`hotBar = highlight + 1`) paints the first step, "OCR with validity checks", red, and the line under it reads "Most sessions that did not pass never reached the first step, OCR with validity checks." The red bar is the second longest on the chart (61%) and the only red on screen.
- **Why it matters:** Red is the page's single "look here" signal. Tech will read it as "OCR with validity checks is the problem" and open that service, while the panel next to it says the sessions never called any service and the cause is not confirmed. This is the most common case on the page (71% in the summary), so the misdirection happens in the typical opened row. It also contradicts I5's caveat, which the summary now carries but the chart drops.
- **Where:** `components/journey/RowPanel.tsx` (`hotBar`, sentence), same logic in `app/journey/[client]/[product]/page.tsx` `StepsTab`.
- **Fix:** When `highlight === 0`, do not color the first step. Mark the gap between "Session created" and the first step instead (a red label or note on the drop, for example "28% never called a service, cause not confirmed"), or leave the chart neutral and keep the sentence, with the caveat. For `highlight > 0`, consider marking the drop (the gap or the "% of previous step" value) rather than painting the next step's bar, which reads as "this step failed".

**N2. "Fewer than 100 sessions" sits next to 1,077, 3,111 and 29,919 sessions.**
- **What:** `compareNote` says "Fewer than 100 sessions" whenever either period is small. In `opened-app.png` Client 14 OCR (1,077), Client 21 (3,111) and Client 09 (29,919) show it, because the earlier period was small. The Sessions cell one column to the left contradicts it.
- **Why it matters:** C1 was about numbers on the same row disagreeing; this replaces one contradiction with another. A reader will ask which number is wrong.
- **Fix:** Name the period: "Fewer than 100 sessions in the 4 weeks before" (or "in this period" when the current one is small). The pill tooltip already has the long form.

**N3. The summary sentence now takes four lines and still names no client.**
- **What:** `default.png`: "In the last 4 weeks, 5 of 29 clients that can be compared (6 of 41 client and product rows) passed a smaller share... (cause not confirmed), 71%... At a step, it was after Liveness, 7%..." Two parentheticals, four numbers in the first clause, and "41 rows" against a table header of "Clients and products (63)" with no explanation of the 22 others.
- **Why it matters:** This is the five-second read. It answers "how many" but not "which", while the table now ranks Client 04 first with 11,908 fewer passed, the single most useful fact on the page.
- **Fix:** Lead with the most affected client and keep one count: "In the last 4 weeks, 6 client products passed a smaller share than the 4 weeks before, led by Client 04 (about 11,900 fewer passed)." Move the client count and "can be compared" detail to a muted line, or drop it.

### Minor

- **N4. Summary wording for single-step and last-step stops.** In `cant-compare.png`: "At a step, it was at the last step (Identity inquiry), 4%". "At a step, it was at the last step" reads clumsily, and Identity inquiry is a single-step product whose table cell says "Single-step product", so sentence and column name the same stop differently. Use "Among sessions that called a service, most ended at Identity inquiry without passing" and align the table label (see I4).
- **N5. "the bundle marked as passed"** in the new Passed note (`RowPanel.tsx`) uses internal vocabulary; rows are "client and product". Say "every session marked as passed".
- **N6. "Before the first step" is not muted or caveated in the Stops most at column,** although it is the bucket with an unconfirmed cause. Add "(not confirmed)" or the muted style to match the summary.
- **N7. Unfixed round 1 minors still visible:** M1 (header "Updated weekly" vs footnote), M5 (two denominators in one panel: legend over 47,870, "Followed the full path" over 34,619), M7 (pulse art crosses "Updated weekly."), M8 ("Service health" in the nav, a banned word, visible on every screen including `error.png`).

Rules checked on the new code: no banned words or dashes in the changed copy (grep over `app/journey`, `components/journey`, `lib/journey/view.ts`); no new colors or components; Better icon keeps its semantic tint inside a neutral pill, which reads as secondary and is acceptable.

---

## Five-second test (default.png)

What a first-time reader takes away: "Five clients got worse. Most stops happen before the first step, cause not confirmed. Client 04 is at the top of the red rows, with about 11,900 fewer passed."

Does it answer the page question?
- **Where do sessions stop:** Yes, with the right caveat, and the "after Liveness" clause gives a place to act on. The 7% share is small enough that a reader may wonder why it is in the headline, but it is honest.
- **Which clients are most affected:** Yes, but from the table, not the sentence. The top row is now the most affected client and the "fewer passed" line makes the size visible. The sentence itself is long (N3) and the eye has to work through four lines of counts before reaching the table.

Net: much better than round 1. The two things to fix next are N1 (the red bar sends Tech to the wrong service in the most common case) and N2 (a new number contradiction in the Change column).

---

## Response (builder)

| Finding | Action |
|---|---|
| N1 red bar on a service when most never called one | Fixed. When most sessions that did not pass never called a service, no step is marked, and the line says the cause is not confirmed (`RowPanel.tsx`, `StepsTab`) |
| N2 "Fewer than 100 sessions" next to large counts | Fixed. Reads "Fewer than 100 sessions in the earlier period" when the earlier period is the small one (`view.ts`, `buildTable`) |
| N3 summary names no client, counts rows | Fixed. The row-count parenthetical is gone and the sentence names the most affected client: "led by Client 04 (about 11,908 fewer passed)" |
| I4 "Single-step product" and repeated "No expected order" | Fixed. Single-step rows say "At OCR, did not pass" or "Before the first step"; no-order rows say "No steps to compare", muted |
| C2 Passed and steps reached do not reconcile | Partly fixed, by design. The panel explains the two definitions. A split of passed sessions by order needs a count the snapshot does not hold (passed sessions that followed the expected order); adding it means a new snapshot query. Listed as an open question for humans |

All checks were rerun after these fixes: 111 Vitest tests, build, and the end-to-end run (axe-core on every state, light and dark, 1440 and 1024 px) with no failures.
