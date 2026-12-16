# Clients Portfolio: spec

## Goal

One page that answers: **which clients need attention now, and how is each client doing?** Exceptions first, totals second. Nothing decorative.

## Users

Product and Tech teams, and client-facing colleagues outside the Product team. They open the page to find clients whose traffic or success rate changed, or to look up one named client.

## Routes

- `/clients` (Level 1): header row, summary line, attention cards, client table.
- `/clients/[clientId]` (Level 2 stub): name, importance, API or SDK, total volume, each service with its volume, links to Failures and Journey.
- `/definitions`: plain definitions of every signal, status, the importance rule and the date comparison rule.

## Done conditions

1. Data comes from BigQuery only, through the existing read-only client, cached 12 hours, with "Refresh now".
2. Date range: Last 30 days (default), Last 90 days, Custom. Previous period has the same length, directly before. Range, environment, search, importance filter and sort are in the URL.
3. Thresholds live in `lib/clients/clients.config.ts` only.
4. Signals (quality drop, volume drop, gone silent) are pure functions returning `{ id, label, severity, sentence }` or null. A new signal needs no UI change.
5. Status rules: At risk, Declining, Healthy, New, Not enough data, as in the prompt.
6. Importance High / Medium / Low from 90-day volume share (80% / 15% / rest). Tier letters never shown.
7. Summary line, up to 5 attention cards, "See all N flagged clients", no-flags line.
8. Table: Client | Importance | Services | Volume | Status, sortable (Client, Importance, Volume), importance filter, 25 rows per page, row opens the client.
9. Search: "/" focuses it, matches name and ID, Enter opens a single match, kept in `?q=`.
10. States: loading skeleton, error with Retry, empty range, search with no match.
11. Wording and visual rules from the prompt (no abbreviations, color only for status, at most 3 text sizes, tabular right-aligned numbers).
12. Motion: cards fade in (200 ms, 40 ms stagger), services expand (150 ms), row hover, reduced motion respected, plus one aesthetic motion that does not compete for attention.
13. Tests written first for every signal, status, tier and date-range rule, with realistic numbers and the listed edge cases.
14. Verified for real: verify skill drives search, 90 days, custom range, services expand, card click, row click; screenshots saved in `screenshots/`.
15. Tests, lint, types and build pass. Branch `feature/clients-portfolio` pushed, pull request opened, nothing merged or deployed.
