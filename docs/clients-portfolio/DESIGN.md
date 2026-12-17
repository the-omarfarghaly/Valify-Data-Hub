# Clients Portfolio: design brief

Written before the UI code. It reuses the Product Pulse frame (`PulseHeader`, `pulse.module.css`, `styles/tokens.css`, the `pp-*` helpers in `styles/pulse.css`) and follows the prompt's design spec, the anti-slop skill and the motion skill.

**Principle:** the eye must know where to look. Exceptions first, totals second. Nothing decorative.

## Page patterns

- `/clients`: **list** pattern (filters and search in the header, a short summary, exceptions, then the paged table).
- `/clients/[clientId]`: **detail** pattern (title, facts, one table, links out).
- `/definitions`: **detail** pattern for reference text.

## Page frame

- Shared header with the Product Pulse nav. New nav item "Clients" (ready). The header's decorative artwork and the lead line are turned off for this page through two new optional props (`art={false}`, no `lead`). Other pages are unchanged.
- Width, padding and background as Service Performance (`.page`, `.main`: max 1280 px, 32 px sides, 16 px on phones).

## Blocks (top to bottom)

1. **Header row.** Left: H1 "Clients Portfolio" (the shared `.title`). Right, in the header's aside slot, one row that wraps on narrow screens:
   - Environment: segmented control, Production | Stage.
   - Date range: segmented control, Last 30 days | Last 90 days | Custom. Custom opens a Start date / End date form with "Apply dates" under the row. Errors show when a field is left or on Apply, and clear as soon as a date is edited. The previous period is not repeated as text (each change sentence names it).
   - Search: `input type="search"`, placeholder "Search clients (press /)", visible label hidden for sighted users (`pp-sr-only`, the placeholder is a format hint only). One magnifier icon (functional, allowed by anti-slop).
2. **Summary line:** one `<p>` of muted body text: "44 active clients · 13 need attention · Top 5 clients make up 78% of volume". The three numbers use the rolling digits (see Motion).
3. **Attention cards:** no heading. A grid of up to 5 equal columns (`repeat(5, minmax(0, 1fr))`, stacking to 1 column under 640 px, 2 to 3 columns in between), equal height. Each card is one link: client name (body, semibold), one status dot, one sentence (body). Card surface, border, radius and shadow are the shared `.card` values. Final text link "See all 13 flagged clients" under the row when more than 5 are flagged. With none flagged, one muted line replaces the row: "No client needs attention in this period."
4. **Client list:** the shared `.tableCard` and table styles. Right-aligned importance filter above it (segmented control All | High | Medium | Low, no heading). When the list is limited to flagged clients, the left side of that row says "Showing flagged clients only" with a "Show all clients" button. Columns: Client | Importance | Services | Volume | Status. Pages of 25 rows with "Previous" and "Next" buttons and "Page 1 of 2". Under the table, one muted small line: "Updated 16 Dec 2026 at 21:14 (Cairo time)" and "Refresh now" (the project's 12-hour cache rule needs the refresh; it sits after the four blocks so it does not compete).

## Table details

- Rows about 48 px: 8 px vertical cell padding, body text. Hover changes the background only (`pp-row`).
- Client: name only, semibold, a real link to `/clients/[id]` (keyboard reachable). The whole row is also clickable, except the services toggle.
- Importance: High, Medium or Low in plain body text. Header "i" note: "Based on each client's share of total volume over the last 90 days." (Journey's `InfoTip`).
- Services: names on one line, commas, ranked by volume, no numbers. More than 3: the top 3 then a text button "+N more"; expanded shows all names and "Show less".
- Volume: count right-aligned, tabular figures; under it the change in small text ("+6%", "-38%"), with an accessible label in words ("Up 6% compared with the previous period"). Hidden for New clients. Header "i" note: "Change compared with the previous period of the same length."
- Status: pill with icon and word for Healthy (green, check), Declining (amber, arrow down) and At risk (red, alert). New and Not enough data: muted text, no pill. Hover or keyboard focus on the pill shows the reason sentence (the same sentence as on the cards) in a tooltip.
- Sort: Client, Importance and Volume headers are buttons with `aria-sort`. Default Volume, highest first.

## Color

- Color only for status: red (At risk), amber (Declining), green (Healthy). Existing tokens `--st-red-*`, `--st-green-*`; amber adds `--st-amber-bg` and `--st-amber-bd` next to the existing `--st-warn-fg`, light and dark.
- Everything else neutral: text, muted text, borders, surfaces, links (text color, underlined). No brand teal accents on this page's content.
- Never color alone: pills carry an icon and a word. The card dot has a shape per status (At risk: filled dot; Declining: ring) and hidden text with the status word, because the spec allows only name, dot and sentence on a card (decision C-11).

## Typography

Three sizes on the page content: H1 30 px (shared `.title`), body 14 px, small 12 px (column headings, the change under Volume, the updated line). Weights 400, 600 and 700. Numbers: `font-variant-numeric: tabular-nums`, right-aligned. The shared nav above the page keeps its own sizes.

## Spacing

4/8 grid. 32 px between the four blocks, 8 to 16 px inside them. Cards: 16 px padding, 8 px between name row and sentence.

## Motion (functional, motion skill tokens only: 100, 150, 200, 300 ms; ease-out in, ease-in out; transform and opacity only)

- Cards fade in on load: 200 ms ease-out, opacity plus a 4 px rise, 40 ms between cards.
- "+N more": the extra names fade in with a 4 px rise over 150 ms. The motion skill bans animating height, so the row grows at once and only the new names animate (decision C-12).
- Row hover: neutral gray background only, 150 ms (existing `pp-row` transition).
- Reduced motion: every animation off (existing global rule plus a check in the rolling digits).

**The one aesthetic touch: rolling digits.** The three numbers in the summary line roll into place like a mechanical counter. Each digit is a column 0 to 9 that slides vertically (`transform: translateY`) to its digit in 300 ms ease-out, left to right with 40 ms between digits. It plays once when the page loads and again when the date range or environment changes, rolling from the old number to the new one, so the change itself is visible. Why it does not compete for attention: it lasts under half a second, sits in muted text, moves only along the text line, and the summary is read after the H1 anyway. Screen readers get the plain number; the rolling columns are `aria-hidden`.

## States

- Loading: skeletons for the summary line, 5 cards and 8 table rows (shared `pp-skel` shimmer).
- Error: one plain sentence, "The client data could not be loaded.", and a "Retry" button.
- Empty range: one muted line in a dashed box: "No client activity in this date range."
- Search with no match: a table row: No client matches "xyz".

## Client page stub (`/clients/[clientId]`)

Same frame. H1 with the client name. A short list: Importance, API or SDK, Volume in the selected range (with the dates), Last transaction (Cairo time), and the account names when there are several. A table of services: Service | Calls | Share of calls, ranked. Links: "Failures for this client" (`/failures?tab=clients&client=...` with the same environment and dates) and "Journey" (`/journey`: no client filter exists there, decision C-13). A "Back to all clients" link keeps the filters.

## Definitions page (`/definitions`)

Shared frame with a lead line, as other pages. One section per page; this work adds "Clients Portfolio": statuses, signals, importance, the date comparison, active clients, volume, success rate, API or SDK. Every number comes from `clients.config.ts`.

## Round 3 changes (2026-12-17, decisions U-01 to U-05)

- Block 2 is now a summary banner (three large numbers, filters on "need attention" and "of which N churned", top-5 share bar).
- New status Churned (no calls for 60 days or more), red with a clock icon.
- Table: a muted Rank column first; Status header note; a Services filter (popover list of checkboxes) beside the importance filter.
- Stagger 30 ms per item (transitions skill).


- Summary banner restyled as three KPI cards with brand-colored top accents and icon chips (decision U-06).
