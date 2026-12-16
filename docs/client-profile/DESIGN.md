# Client Profile: design brief

Written before the UI code. Same product as Level 1: same frame (`PulseHeader` without lead or artwork), tokens, card style (`.card`), status pill (`StatusPill`), date range control (`DateRangeControl`), skeletons (`pp-skel`), table styles, text sizes and motion. Skills applied: anti-slop, motion, dataviz.

**Page pattern:** detail. **Question:** what is going on with this client, and where should I look next? Order: is anything wrong, which service, is it only this client, when did it change, where to dig.

## Blocks (top to bottom, at most 4)

1. **Header** (`ClientHeader`, in the shared header slots)
   - Text link above the H1: "Clients Portfolio". It goes to `/clients` with every Level 1 parameter it arrived with (environment, range, search, importance, flagged, sort), so Level 1 opens exactly as it was left.
   - H1: the real client name. Beside it two small neutral labels (border and muted text, no color): "High importance" and "SDK" or "API".
   - Right: environment and date range (Level 1's controls, without search). Values come from the URL Level 1 passed.
   - Under the H1, one muted line: "545,564 transactions · 98% success rate · Last transaction 2 hours ago".
2. **Attention cards** (`ServiceAttentionCards`): no heading. Up to 3, by severity, then by the service's earlier volume. Each card: one status dot (Level 1 shapes), the change sentence, then the peer sentence when there is one. Cards are buttons: a click or Enter scrolls to the service's row, moves focus there and highlights it for about 1 second. No signal: one muted line, "Nothing needs attention for this client in this period."
3. **Daily volume chart** (`DailyVolumeChart`): inline SVG, full width, 220 px tall. One 2 px line in the neutral text color at reduced strength (`--pp-muted`), no fill, no legend, no second axis. Value axis on the left with 3 to 4 round ticks and light hairline gridlines only there; date labels at the start, middle and end. Over 90 days the points are weekly and the axis label reads "Weekly transactions"; otherwise "Daily transactions". Each point is reachable: hover anywhere in the plot snaps to the nearest point (crosshair and an 8 px marker); arrow keys move between points when the chart has focus. The tooltip reads "12 Dec 2026: 1,630 transactions" (weekly: "3 to 9 Nov 2026: 12,345 transactions") and is also announced. A visually hidden table lists every point.
4. **Services table** (`ServicesTable`): Service | Volume | Success rate | Main failure reason | Status. All services, by volume, highest first.
   - Service: name, and under it two small text links "View failures" and "View journey".
   - Volume: count, under it the change in small text ("-12%"), hidden for New and Not enough data (Level 1 C-16). Header note: "Change compared with the previous period of the same length."
   - Success rate: current rate, under it "was 94%" in small text (hidden when there were no earlier calls).
   - Main failure reason: "Incorrect or unsupported document type (58%)", with a small neutral label "User side" or "Our side" when the category says so. "No failures" when there were none.
   - Status: Level 1's `StatusPill`, with the same sentence as the card on hover or focus.

## Wording, color, type, spacing

Level 1's rules unchanged: plain words, no abbreviations, importance as High / Medium / Low, full change phrases (small change text under a number is explained by the header note), facts only, thousands separators, percentages without decimals unless under 10. Color only for status; labels and chart neutral. Three text sizes (30, 14, 12 px), tabular right-aligned numbers, 4/8 spacing, 32 px between blocks, rows about 48 px.

## Motion

- Cards fade in with Level 1's card motion (200 ms, 40 ms between cards).
- Row highlight after a card click: a neutral tint over the row that fades out with opacity over 1,000 ms (an optical exception to the 300 ms token, as the spec asks for about 1 second; decision P-08).
- Chart: no draw animation. The tooltip appears at once.
- Reduced motion: the global rule removes all of it; the row is still focused and tinted, without the fade.

## States

- Loading: skeletons for the summary line, cards, chart and table rows.
- Error: Level 1's plain message with Retry.
- No traffic in range: "No transactions for this client in this period. Last transaction: 14 Oct 2026." (header still shown).
- New client: services show status New; no comparisons, no cards beyond what the rules give (none).
- Unknown ID: H1 "Client not found" and a link back to Clients Portfolio.

## Mobile (375 px)

Blocks stack; header controls wrap under the title; the chart keeps full width (the SVG scales); the services table scrolls inside its box (Level 1's positioned scroll box).

## Definitions page

Adds: peer comparison rule, "Service stopped", weekly points rule, and "Our side" and "User side".
