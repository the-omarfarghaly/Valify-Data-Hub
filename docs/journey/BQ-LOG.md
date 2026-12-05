# Journey: BigQuery cost log

Budget (prompt section 4.4): no single query over 20 GB, total under 80 GB for the build. The page itself never queries BigQuery while it reads the snapshot (D-07), so its runtime cost is 0 bytes.

All queries are read-only. They ran through the BigQuery connector because the `bq` CLI in the build session had no credential ("Invalid Credentials"). The snapshot script (`scripts/journey-snapshot.ts`) runs the same SQL with the app credential and applies the same limits itself: it dry-runs every query first, refuses any query over 20 GB and any run over 80 GB, and sets `maximumBytesBilled` to 20 GB on each job.

The source tables are not partitioned, so the date window does not change the bytes. Only the columns read do.

## Queries run on 2026-12-03 (UTC)

| # | Query | Dry run (GB) | Billed (GB) | Note |
|---|---|---|---|---|
| 1 | Connection test (small `SELECT`) | | 1.025 | |
| 2 | Connection test (small `SELECT`) | | 1.025 | |
| 3 | Column list (`INFORMATION_SCHEMA`) | | 0.011 | |
| 4 | `sql/journey/snapshot_timing.sql` | 5.19 | 5.194 | |
| 5 | `sql/journey/snapshot_server.sql` | 19.90 | 19.897 | First draft dry-ran at 20.12 GB. `last_updated` and `organization_name` moved to query 4, so it fits under 20 GB. |
| 6 | `sql/journey/snapshot_app.sql` (version with an `ocrstop` section) | 13.87 | 13.874 | The `ocrstop` section did not follow spec Q15 (gap from OCR start, next session with or without a call). It is no longer used. |
| 7 | `sql/journey/snapshot_ocrstop.sql` | 6.21 | 6.208 | Replaces that section. Follows spec Q15. |
| | **Total billed** | | **47.23** | 59% of the 80 GB budget |

Dry runs bill 0 bytes. Other dry runs during the build (drafts of queries 5 and 6) are not listed.

## Current SQL, one full snapshot refresh

| Query | Dry run (GB) |
|---|---|
| `snapshot_server.sql` | 19.90 |
| `snapshot_app.sql` (current version, without `ocrstop`) | 13.46 |
| `snapshot_ocrstop.sql` | 6.21 |
| `snapshot_timing.sql` | 5.19 |
| **Total per refresh** | **44.76** |

A weekly refresh from the summary tables (`sql/journey/summary_*.sql`, not run) is estimated in that folder's README.

## Columns that drive the cost

| Columns | GB (dry run) |
|---|---|
| `public_transaction.meta_data` | 14.10 |
| `public_transaction`: `environment`, `bundle_session_id`, `service_name`, `status`, `time` | 2.08 |
| `public_transaction`: `error_codes`, `last_updated`, `transaction_id`, `api_version`, `service_version`, `ml_errors` | 2.12 |
| `public_bundlesession`, core columns | 2.05 |

`meta_data` and `ml_errors` are read only by the snapshot script, never by the page.
