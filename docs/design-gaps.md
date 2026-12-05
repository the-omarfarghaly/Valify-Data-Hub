# Service Performance: Differences From the Design

Design source: `design/service-performance/` (Claude Design handoff bundle, committed 2026-11-29).
Built page: `app/service-performance/page.tsx`.

## Matched

- Layout, spacing, radii and type sizes from `Main.dc.html` (header with artwork, page nav, sticky filter bar, summary cards, table, footnote).
- Valify tokens (`ds/valify/styles/tokens.css`) and the light and dark theme values, in `styles/tokens.css`.
- Montserrat (Regular, Medium, SemiBold, Bold) from the bundle, loaded with `next/font/local`.
- Artwork: header rings and pulse line, Valify mark, empty-state illustration, all status and state icons.
- Animations: number count-up (300 ms, cubic ease-out), row fade-in with 25 ms stagger, status pop on reload, skeleton shimmer, 150 ms hover and button transitions. All are off with reduced motion.
- States: data, loading, empty, error, nothing to compare.
- Status rules and sort order: Worse first (largest drop first), then Stable, Better, Can't compare.

## Not matched, and why

| # | Design | Built | Why |
|---|---|---|---|
| 1 | Status pill delta at 90% opacity | Full opacity | At 90%, the delta inside the green "Better" pill is 4.33:1, below WCAG AA (4.5:1) |
| 2 | Theme button label switches between "Dark mode" and "Light mode" with `aria-pressed` | Label stays "Dark mode", pressed state shows on or off | A toggle button with `aria-pressed` must keep the same label, or screen readers announce the opposite of the state. The first visit follows the system theme; the choice is remembered |
| 3 | Environment change resets the period to 30 days | Environment change keeps the period | Keeps the view a person picked; the design's reset looked like a prototype shortcut. Easy to switch back if intended |
| 4 | "Custom" period has no picker in the design | From and To date fields with Apply, shown under the filters | The design shows the button but not the picker |
| 5 | No refresh control | "Refresh now" next to "Updated ..." | Agreed requirement: 12 hour refresh plus an on-demand button |
| 6 | Calls column shows only the number | Adds a line under it: change vs before, and a "Big drop" or "Big rise" flag with an icon | Agreed requirement: volume is judged separately from success rate. Uses `config/thresholds.ts`. New color token `--st-warn-fg` (not in the design) |
| 7 | Can't compare only when there is no earlier data | Also when either period has fewer than 100 calls, with a "Fewer than 100 calls" note under the pill | Thresholds are deliberately loose; tiny services swing too much to judge |
| 8 | Footnote names only the 2 point rule | Footnote also explains the 100 call minimum and the volume flags, with values read from `config/thresholds.ts` | So the page explains every rule it applies |
| 9 | Table cells could wrap at laptop width | Headers and cells stay on one line; the table scrolls sideways | Cells wrapped into 3 lines at 1024 px. The scroll area is keyboard focusable and labelled |
| 10 | Status pop alternates between two keyframes (`pp-pop-a` / `pp-pop-b`) to replay in place | One keyframe | The table remounts on every filter change, so the animation always replays |
| 11 | Service name cell is a `td` | Row header (`th scope="row"`) | Screen readers announce the service with each cell |
| 12 | `Tablet.dc.html` artboard | Same component, responsive CSS from `pulse.css` (art and "soon" nav hidden under 860 px) | No separate tablet layout in the design; checked at 834 px and 390 px with no sideways page scroll |
| 13 | Fixed order (worst first) | Every column except Cause sorts both ways. First click surfaces problems first (lowest rate, biggest drop, most calls); rows with nothing to compare stay at the bottom. Sort is kept in the URL (`?sort=&dir=`) | Requested 2026-11-29. Headings are buttons with `aria-sort`, and the new order is announced to screen readers |
| 14 | "Change" column, "Before: x%" | "Success rate change", "Previous: x%"; calls line reads "vs previous" | "Change" did not say change of what, and "before" did not say before what. Requested 2026-11-29 |

---

# Journey: Notes on the Design

There is no design handoff for the Journey page. Claude Design could not be used (D-08): the available sync tool only syncs design systems, not new screens. The page was designed in code with the existing system (tokens, Montserrat, header, filter bar, status pills, empty and error states from Service Performance). Design notes and screenshots: `design/journey/DESIGN.md`. Design review: `design/journey/REVIEW-*.md`.

| # | Rule or pattern | Built | Why |
|---|---|---|---|
| 1 | At most 4 font sizes | 12, 14 and 20 px plus the default body size, inside the Journey content | The shared header and filter bar keep their sizes (D-19) |
| 2 | One attention color | Red marks the Worse change and the step most sessions never reached. Better is a neutral pill with an up icon | Design review round 1, finding I7 (D-20) |
| 3 | Row-open animation | 240 ms, off with reduced motion | Prompt asks for 200 to 300 ms |
| 4 | Error state | Shared header and navigation above the error card, with "Try again" | Design review round 1, finding I8: a way out when retry keeps failing |
