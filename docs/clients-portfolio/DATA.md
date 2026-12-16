# Clients Portfolio: data

All facts from BigQuery (`valify-cloud`, `europe-west1`) on 2026-12-16, read-only queries.

## Tables and fields

| Need | Table | Field | Confirmed fact |
|---|---|---|---|
| Client identifier and name | `valifyanalytics.public_transaction` | `organization_name` (STRING) | No organization ID column exists. Never NULL or blank since 2026-06-01. Production: 62 names, 61 ignoring case. Grouping rules: decision C-02 |
| Service | `public_transaction` | `service_name` (STRING) | One row per call, one service per row |
| Success | `public_transaction` | `status` (BOOLEAN) | Same definition as Service Performance: success rate = rows with `status = true` / all rows. Shared code: `periodStats` and `CAIRO_DAY_SQL` in `lib/data/service-performance-types.ts` |
| Day and last transaction | `public_transaction` | `time` (STRING, UTC) | Parsed with `SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC')`, days in Africa/Cairo. Last transaction = latest parsed `time` up to the end of the range |
| API or SDK | `public_sdkeventlog` joined to `public_bundlesession` | `bundle_session_id`, `created_at` (STRING, UTC), `organization_name` | No API or SDK field exists in `public_transaction`. A client with SDK runs is "SDK + API"; the rest are "API only" (C-04) |
| Environment | all | `environment` | Only `production` and `stage` |

## Queries (in `lib/clients/sql.ts`)

- `CLIENTS_SQL`: per account name and service, calls and successes in the selected and previous range, calls in the 90-day importance window, last Cairo day and last call time. **2.14 GB** per run, whatever the range.
- `INTEGRATION_SQL`: account names with at least one SDK run in the importance window. **1.29 GB** per run.

Both are cached 12 hours. The SDK query is keyed by environment and window only, so it runs about once a day.

## Checks

- **Reconciliation with Service Performance** (production, 16 Nov to 15 Dec 2026 vs 17 Oct to 15 Nov): calls 2,416,986 and successes 2,233,907 in the range, 1,992,448 and 1,807,423 before. Identical on both pages.
- **Default view, same range:** 195 account and service rows from 53 account names. After grouping: 44 active clients, 13 need attention, top 5 clients make up 78% of volume. Importance: 6 High, 8 Medium, the rest Low.
- **Hand-overs found** (one name stops the day the next starts, shared services): Klivvr to klivvr-CF (2026-11-10), Raya to RayaCorp-CF (2026-11-18), Menthum to menthum (2026-09-08), Wilzy_live_bundle to wilzy (2026-10-24), Lucky_live_bundle to Lucky-CF (2026-12-01), premium_card_live_bundle to premiumcard (2026-10-19 to 21). Found by matching names with the same first four letters where one starts within 3 days of the other stopping.
- **SDK:** 24 production account names had SDK runs from 17 Sep to 15 Dec 2026.

## Sample: does a client use the SDK?

```sql
SELECT DISTINCT bs.organization_name
FROM `valify-cloud.valifyanalytics.public_sdkeventlog` sel
JOIN `valify-cloud.valifyanalytics.public_bundlesession` bs
  ON sel.bundle_session_id = bs.bundle_session_id AND sel.environment = bs.environment
WHERE sel.environment = 'production' AND SUBSTR(sel.created_at, 1, 10) BETWEEN '2026-09-17' AND '2026-12-15'
```
