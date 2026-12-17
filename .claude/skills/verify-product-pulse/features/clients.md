# Clients Portfolio (`/clients`, `/clients/[clientId]`)

## Sub-features
Environment and date range (Last 30 days, Last 90 days, Custom), search with "/" and Enter, summary line with rolling digits, up to 5 attention cards and "See all N flagged clients", importance filter, sort (Client, Importance, Volume), services "+N more", status reason tooltip, pages of 25, client page with Failures and Journey links, Definitions page.

## How to get to it (user POV)
Nav "Clients". Press "/" and type a name to find a client; click a card or a row to open it. Change the range at the top right.

## Driving it with Playwright
| Journey | What it proves |
|---|---|
| `clients-default` | H1, summary sentence, 1 to 5 cards, 25 rows, Volume sort, axe (light) |
| `clients-search` | "/" focuses search, typing filters at once (`?q=`), no-match message, Enter opens the only match |
| `clients-90d` | `range-90d` changes the URL and the summary; cards say "previous 90 days" |
| `clients-custom` | `range-custom`, labels "Start date" / "End date", `range-apply`; 12-day range says "previous 12 days" |
| `clients-services` | `services-toggle` by keyboard: `aria-expanded`, "Show less", row not opened |
| `clients-card` | first `attention-card` opens the client with the same H1 |
| `clients-row` | a row click opens `/clients/klivvr`; facts and the Failures link; axe (client page) |
| `clients-flagged` | `see-all-flagged` lists exactly the flagged clients (`?show=flagged`) |
| `clients-tooltip` | focusing a `status-pill` shows the reason sentence |
| `clients-mobile` | 375 px: no page-wide scroll, cards in one column |
| `clients-dark` | dark theme screenshot and axe |
| `clients-rank` | the rank of a client stays the same while searching |
| `clients-service-filter` | the Services list filters to clients using Phone OTP (`?services=otp`); Escape closes it |
| `clients-churned` | "of which N churned" lists exactly N Churned clients (90 days) |
| `clients-stage-only` | "N stage only" lists BankFAB and the other Stage only clients |
| `clients-status-note` | the Status note explains every status with its numbers |
| `clients-no-flags-synthetic` | the no-flags line; needs the synthetic server (below); skipped by `all` |

Stable handles: `data-testid` `summary-banner`, `banner-flagged`, `banner-churned`, `banner-stage`, `client-rank`, `client-importance`, `client-services`, `client-volume`, `service-filter`, `service-filter-list`, `service-option` (`data-service`), `client-search`, `range-30d`, `range-90d`, `range-custom`, `range-apply`, `env-production`, `env-stage`, `summary-line`, `attention-card`, `see-all-flagged`, `no-flags`, `importance-all|high|medium|low`, `sort-client|importance|volume`, `client-row`, `services-toggle`, `status-pill`, `no-match`, `page-next`, `client-facts`, `link-failures`, `link-journey`, `back-to-clients`. Client names carry `data-client-name`.

## Gotchas
- Fixtures needed with `PP_TODAY=2026-12-16`: production `clients` for 16 Nov to 15 Dec, 17 Sep to 15 Dec and 25 Nov to 6 Dec 2026 (importance window 17 Sep to 15 Dec), and `clients-integration` for 17 Sep to 15 Dec. Without them the page shows "The client data could not be loaded." and the log names the missing key.
- No-flags state: real data had flagged clients in every range tried. Run it on synthetic data:
  `npx tsx --conditions=react-server .claude/skills/verify-product-pulse/scripts/synthetic-no-flags.ts .verify/synthetic 2026-12-16`,
  then `PP_FIXTURE_DIR=$PWD/.verify/synthetic PP_TODAY=2026-12-16 launch.sh 3101` and drive `clients-no-flags-synthetic`.
- `launch.sh` clears `.next/cache/fetch-cache`; without that, results cached from another fixture folder are served.
- Wait about one second after load: cards fade in and the summary digits roll.
- Do not run `npm run build` while a verify server is up: the build rewrites `.next` and breaks the dev server. Run cleanup, build, then launch again.
