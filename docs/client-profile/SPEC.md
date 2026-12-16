# Client Profile (Level 2): spec

## Goal
One page per client at `/clients/[clientId]` that answers: **what is going on with this client, and where should I look next?** In this order: is anything wrong, which service, is it only this client, when did it change, where to dig.

## Users
Product, Tech and client-facing teams, arriving from the Clients Portfolio (a card, a row or search).

## Done conditions
1. Replaces Level 1's minimal client page at the same route.
2. Header: back link "Clients Portfolio" that restores Level 1 exactly (range, environment, search, filters, sort); H1 real client name; neutral labels "{High|Medium|Low} importance" and "API" or "SDK"; environment and date range on the right; one summary line "{N} transactions · {X}% success rate · Last transaction {relative time}".
3. Up to 3 attention cards by severity, per service, built from Level 1's signals and thresholds; peer sentence for success rate drops when at least 3 other clients use the service; card click scrolls to and highlights the service row; muted line when nothing needs attention.
4. Daily volume chart: one neutral line, point tooltips "12 Dec 2026: 1,630 transactions", weekly points over 90 days with the label "Weekly transactions", accessible alternative.
5. Services table: Service | Volume | Success rate | Main failure reason | Status, all services by volume; "View failures" and "View journey" links per row, filtered to client and service where the page supports it.
6. States: loading skeletons, error with Retry, no traffic in range, new client, unknown client ID.
7. Wording, color, type, spacing and motion rules as Level 1. Real client names everywhere, never masked.
8. Definitions page: peer comparison rule, "Service stopped", weekly aggregation rule.
9. Tests first for service signals, peer sentences, weekly switch, new client, no traffic, unknown client.
10. Level 1 keeps working: its tests and verify journeys pass.
11. Verified with the verify skill; screenshots in `docs/client-profile/screenshots/`.
12. Branch `feature/client-profile`, pull request against `feature/clients-portfolio`. Nothing merged or deployed.
