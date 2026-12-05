# Journey page: design review, round 1

Reviewer: fresh eyes, design-verdict method (Product, UX and UI lenses merged).
Material: `design/journey/screens/*.png` (light, 1440 px), `app/journey/**`, `components/journey/**`, `lib/journey/view.ts`, `lib/journey/page-model.ts`, compared with Service Performance, Failures, `components/pulse/**` and `docs/design-gaps.md`.

Page question: "Where do sessions stop, and which clients are most affected?" Readers: Product and Tech, weekly review.

**Score: 6/10.** The structure is right (one sentence, a sorted table, open a row for detail, full report one click away) and the system is reused faithfully. But three places on screen put numbers side by side that contradict each other, and in a review meeting that is where the discussion goes off course.

---

## Critical

### C1. "Can't compare" rows still show a signed change, and sorting by Change puts them at the top
- **What:** Rows with the "Can't compare" pill still print a change value in the Change column: Client 36 "-25.2 pts", Client 14 "-9.5 pts", Client 33, bundle 2 "+42.7 pts". Only rows with no earlier period at all show "No earlier data". Sorting by Change (`sortRows`, `change` comparator) uses `changePts` whatever the status, so the biggest "rise" and second biggest "drop" on the page are rows the page itself says cannot be compared.
- **Where:** `opened-app.png` and `cant-compare.png` (bottom block of the table); `components/journey/JourneyTable.tsx` (Change cell renders whenever `changePts !== null`); `lib/journey/view.ts` `sortRows`.
- **Why it matters:** The status says "do not trust this delta" and the cell next to it states the delta in the same weight as real ones. Someone in the meeting will read "-25.2 pts" out loud. The rule (fewer than 100 sessions) exists so small samples do not drive decisions, and the Change column undoes it.
- **Fix:** When status is `cant_compare`, do not print the delta. Show the reason in the Change cell in the muted 12 px style (`Fewer than 100 sessions` or `No earlier data`), the same way Service Performance puts "Fewer than 100 calls" under its pill (design-gaps SP #7). In the Change sort, keep `cant_compare` rows at the bottom in both directions, as Service Performance does.

### C2. The opened row shows "Passed 57%" above a bar that says only 31% of sessions reached the last step
- **What:** For Client 07 (OCR, Liveness, Face match) the outcome bar says Passed 57% (27,434). Directly below, "Where sessions stopped" shows Face match reached by 31%, and "Followed the full path: 43%". A reader concludes more sessions passed than reached the final step. The explanation (Passed means "marked complete and successful", which does not require the expected order) lives only on How we count.
- **Where:** `opened-app.png` (Client 07 panel); `components/journey/RowPanel.tsx`; definitions in `how-we-count.png`.
- **Why it matters:** This is the panel the page question points to. An unexplained contradiction in it makes Tech doubt the whole snapshot and turns the review into a data debate.
- **Fix:** When `passed > reach[last step]`, add one muted line under the outcome bar, for example "Passed counts sessions marked successful. 12,666 of them did not call every step of the expected order." Better: split the Passed segment into "Passed, full path" and "Passed, other path" so the two numbers visibly reconcile.

---

## Important

### I1. The summary counts clients; the table shows client and product rows
- **What:** The sentence says "5 of 29 clients that can be compared passed a smaller share", but the table shows six red "Worse" pills (Client 10, bundle 1 appears twice) under a header "Clients and products (63)". `summarySentence` builds sets of `clientKey`; the table lists rows.
- **Where:** `default.png`, `opened-app.png`; `lib/journey/view.ts` `summarySentence`.
- **Why it matters:** The first thing a reader does is check the sentence against the red pills just below it. A mismatch on the first count costs trust in everything else.
- **Fix:** Count the unit the table shows: "6 of 35 client products that can be compared passed a smaller share...". Or keep clients and say both: "5 clients (6 products)".

### I2. "Most affected" is ranked by percentage points, not by how many sessions are affected
- **What:** Worse rows are sorted by the size of the drop. Client 33, bundle 3 (106 sessions, -36.7 pts, about 39 fewer passes) comes first; Client 04 (89,804 sessions, -13.3 pts, about 11,900 fewer passes) is third. Nothing on Level 0 shows the size of the impact.
- **Where:** `default.png`; `lib/journey/view.ts` `sortRows` (`byStatus`).
- **Why it matters:** The page asks "which clients are most affected". For Product and Tech, affected means sessions lost. A 106-session client at the top sends the meeting to the wrong row first.
- **Fix:** Within Worse, sort by sessions lost (sessions x change), or add a "Fewer passed" count under the Change value (12 px muted, like Service Performance's calls line) and sort Worse by it. Keep the pts value as the main number.

### I3. "Where sessions stopped" shows where sessions got to, and the answer the page leads with is never drawn
- **What:** The bar block titled "Where sessions stopped" plots steps reached (Session created 100%, OCR 61%, Liveness 47%, Face match 31%). The red highlight for the step where most sessions stop is skipped on purpose for "before the first step" (`hot = i === p.highlight && i > 0`). That is the most common answer on the page (71% in the summary), so in the typical opened row the chart has no highlight and the answer appears only as a 12 px muted sentence.
- **Where:** `opened-app.png`; `components/journey/RowPanel.tsx`.
- **Why it matters:** The title says one thing and the bars show its opposite. The single place where color could say "here" stays silent for the main case.
- **Fix:** Rename the block "Steps reached" (as the full report already does: "Steps reached, in order"). Show the drop between bars as the stop: highlight the gap or the next bar's label in red, including the gap between "Session created" and the first step when that is where most sessions stop.

### I4. "Stops most at" often holds a non-answer, and the step it names is ambiguous
- **What:** In the column that answers the page question, many cells are not a place: "Single-step product", "No expected order", "Different service orders", "No stops". For real steps, "Liveness" reads as "failed at Liveness", but the definition is "the last step reached before stopping", and the opened row says "stopped after Liveness".
- **Where:** `default.png`, `opened-app.png`; `lib/journey/view.ts` `stopsMostAt`; `how-we-count.png` ("Stops most at").
- **Why it matters:** A reader scanning the column cannot tell answers from labels, and Tech will look at the wrong service when a step is named.
- **Fix:** Put non-answers in the muted 12 px style with a dash-free placeholder like "Not one order" so real stops stand out. Name steps by what happened: "After Liveness" or "At Face match (did not pass)", matching the Level 1 sentence word for word. For single-step products, say "At OCR" instead of "Single-step product"; there is only one place to stop.

### I5. The headline's "where" answer is the bucket with an unconfirmed cause, stated without that caveat
- **What:** "The most common place to stop was before the first step (71% of sessions that did not pass)." Everywhere else this bucket is "Not started (Cause not confirmed)", including the footnote and the opened row.
- **Where:** `default.png`; `lib/journey/view.ts` `summarySentence`.
- **Why it matters:** The first sentence a reader takes away is the least actionable and least certain one, and it reads like a finding. Product may act on it.
- **Fix:** Add the caveat to the sentence ("before any service was called, cause not confirmed"), and add a second clause naming the most common stop at a real step, for example "Among sessions that started, most stopped after OCR (n%)."

### I6. Shares that do not add up
- **What:** "Why sessions ended before the first step" lists "No service called 100% (13,251)" and "First service called was not the first step <1% (3)": more than 100% in total. In the full report, Liveness shows 22,506 sessions in the steps table and 22,507 on its card.
- **Where:** `opened-app.png`; `report-steps.png`; `lib/journey/view.ts` `pct` (rounds 99.98% to "100%").
- **Why it matters:** Small, but the readers are exactly the people who add columns. Each slip is another reason to doubt the bigger numbers.
- **Fix:** In `pct`, never show "100%" unless the value is exactly 1; show ">99%" (the mirror of "<1%"). Use one source for the per-step session count in the report table and the card.

### I7. Green "Better" pill is a second attention color
- **What:** The rule allows one attention color. Red marks Worse, but Better rows carry a green filled pill that draws the eye as strongly. design-gaps Journey #2 records this as a choice (D-20), but it still breaks the stated rule.
- **Where:** `opened-app.png` (Better block); `components/journey/JourneyTable.tsx` (`PILL.better = "green"`).
- **Why it matters:** On a page about where things go wrong, green competes with red for the first glance, and the rule was set for that reason.
- **Fix:** Render Better like Stable (neutral outline, up-arrow icon, "Better" text). Keep red as the only color that means "look here".

### I8. The error state drops the header, navigation and data date
- **What:** `app/journey/error.tsx` renders only the error card: no Product Pulse header, no nav, no "Data as of". The screenshot is a lone card at the top of a blank page.
- **Where:** `error.png`; `app/journey/error.tsx`.
- **Why it matters:** "Try again" is the only way out. If retrying fails (a missing snapshot will keep failing), the reader has no route to Service Performance or Failures except the browser.
- **Fix:** Render `PulseHeader` (current "journey") above the error card, as the main page does, so the nav stays.

---

## Minor

- **M1. Header says "Updated weekly", footnote says "Updated when the snapshot script runs."** `default.png` aside vs footnote; `stale.png` shows both next to a "47 days old" banner. Pick one: "Weekly snapshot, last run 29 Nov 2026." Drop "Updated weekly" when the stale banner shows.
- **M2. Product line holds non-product labels.** Rows read "Client 14 / No service called", "Other service orders", "No expected order" where a product name normally goes (`default.png`, `opened-app.png`). Show these in italic muted style (like the "May be an early stop" note) so they read as a state, not a product.
- **M3. Off-grid spacing.** `journey.module.css`: pill `padding: 0 12px 0 8px`, `padding: 12px 16px` (line 207), `margin-top: 2px` (chevron), `padding: 2px` (switch). Use 8 or 16 (pill: `0 16px 0 8px` or `0 8px`); 4 px half-steps are fine where the shared CSS already uses them.
- **M4. Not started segment fades into the empty track.** The hatched `--gray-200/300` segment against `--pp-seg-bg` is well under 3:1 non-text contrast (`opened-app.png`, 28% of the bar). The legend carries the meaning, so it passes WCAG, but the segment looks empty. Use `--gray-400` stripes on `--gray-200`, and make "Stopped" a solid tone that differs from it.
- **M5. Two denominators in one panel.** The legend uses all 47,870 sessions; "Followed the full path 43%" and "Retried 44%" use the 34,619 that called a service. The note says so, but it sits on the far right in 12 px. Move "Of the 34,619 sessions that called a service:" in front of the two figures.
- **M6. Font sizes.** Journey content uses 12, 14 and 20 px, plus 18 px from the shared `.errTitle` in the error state. That makes four, so it is within the limit, but `DESIGN.md` and the CSS header comment say three. Correct the docs, or use 20 px (`.h2`) for the error title.
- **M7. Header art crosses text.** The pulse line runs through "Updated weekly." and next to "How we count" (`default.png`, `report-steps.png`, where the aside sits lower). Move the aside left of the art, or lower the art's opacity behind text.
- **M8. "Service health" in the shared nav.** The nav label uses a banned word on this page. It is outside the Journey content and shared with other pages, but it shows in every Journey screenshot. Rename it "Service performance" in `PulseHeader` (it is the page's own title).
- **M9. How we count ends with repository paths** (`docs/Journey_Data_Spec.md`, `docs/journey/DECISIONS.md`). Product readers cannot open these. Link them, or name the owner to ask.

Rules checked and passing: only the existing system (tokens, Montserrat, pulse header, filter bar, pills, empty and error patterns); row-open animation 240 ms with `prefers-reduced-motion` turning off the panel animation and the chevron and bar transitions; `aria-expanded` and `aria-controls` on the row button; `aria-sort` on every sortable header; text contrast (muted `#4B5563` on white is about 7.5:1, red `#B91C1C` about 6.5:1); Journey copy has no banned words or dashes (grep over `app/journey`, `components/journey`, `view.ts`, `page-model.ts`).

What works well: the single summary sentence above the table; Worse rows first; the opened row kept in the URL; App + server and Server only badges that explain the missing in-app data; the empty state's one-click recovery ("Show last 4 weeks, all clients"); "% of all sessions / % of previous step" switch; failure reasons that carry the code and its plain meaning in the full report.

---

## Five-second test (default.png)

What a first-time reader takes away in five seconds: "Some clients got worse: 5 of 29. Most stops happen before the first step. Here is a list with red at the top, led by Client 33, bundle 3."

Does it answer the page question?
- **Where do sessions stop:** Only partly. The answer given ("before the first step") is the bucket with an unconfirmed cause, and the sentence does not say so. A reader leaves thinking they know where sessions stop when the page knows least about that place (I5).
- **Which clients are most affected:** Not reliably. The sentence names no client. The eye goes to the first red row, a 106-session client, while the client losing the most passes (Client 04, about 89,800 sessions) is third and looks the same (I2). The reader also sees six red pills against "5 clients" (I1).

Fix the five-second read with three changes: count the same unit as the table, caveat or split the "before the first step" answer, and rank or annotate Worse rows by sessions lost so the top row is the most affected one.

**The one thing to fix first:** stop showing deltas for "Can't compare" rows and keep them out of the Change sort (C1). It is a small code change, and it removes the most misleading numbers on the page.
