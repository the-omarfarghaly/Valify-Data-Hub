# Client Profile: data

All facts from BigQuery (`valify-cloud`, `europe-west1`) on 2026-12-16, read-only queries. Level 1's `docs/clients-portfolio/DATA.md` still applies.

## Where each number comes from

| Need | Source | Reused code |
|---|---|---|
| Calls and successes per service per day for the client | The Failures base: `FAILURES_SQL` on `public_transaction` (one row per day, service, account name and failure signature, successful calls included), cached 12 hours and shared with `/failures` | `getFailureBase`, `periodStats` (Service Performance success definition: `status = true`) |
| Main failure reason per service, with its share | Same base, each failed row classified by the Failures page's rules | `signatureClassifier` (moved out of `aggregate`, now shared), `config/error-categories.ts` |
| "Our side" or "User side" | No BigQuery field. The Failures categories decide it: `valify_platform` is our side, `user_input` is user side. Other categories (provider, client integration, legitimate decline, no error code, owner not confirmed) get no label (decision P-05) | `CATEGORIES` |
| Other clients' success rate per service | Same base, all account names except the client's own, selected and previous period; number of other clients with calls in the selected period | |
| Importance, API or SDK, status rules | Level 1's Clients Portfolio (cached) | `getClientsPortfolio`, `tier.ts`, `signals.ts`, `clients.config.ts` |
| First and last transaction | New `LIFETIME_SQL`: `MIN` and `MAX` of the parsed `time` per `organization_name`, all time. 1.7 GB per run, cached 12 hours per environment | |

## Checks on real data (production, 16 Nov to 15 Dec 2026)

- **The Failures base and Level 1 agree exactly.** Sum of calls over both periods: 4,409,434 in both (30 days); 9,840,136 (90 days, 17 Sep to 15 Dec); 2,051,508 (25 Nov to 6 Dec).
- **Per client:** Klivvr 545,564 calls (98.19% success), Safe live bundle 25,396, Nawy 8,288, PAM 14,408, the same volumes as the Clients Portfolio.
- **Peers in practice:** Safe live bundle's facial_recognition dropped from 99% to 93% while other clients stayed at 99%; its passport_ocr dropped from 93% to 91% while other clients also dropped, to 78%; its liveness_detection dropped from 78% to 70% while other clients rose to 73%.
- **Lifetime:** 87 production account names. Example of a client with no recent calls: Banque Du Caire, last call 16 Jan 2020.
- **Rows:** the 30-day Failures base has 11,909 rows, 90 days 30,031.

## URL filters on other pages

- `/failures` already accepts `client` (an account name, By client tab) and `service`. Used as is.
- `/journey` accepted no client or service filter. A read-only `?client=` filter was added (decision P-03). No service filter: Journey rows are client products, not single services.
