# Weekly refresh of the Journey summary tables (not run)

The refresh reuses the snapshot queries, so the tables and the snapshot always follow the same rules.
Run once a week, on Monday, for the week that just ended (`@start_day` = that Monday, `@end_day` = that
Sunday plus 2 days, `@data_end` = today).

For each query, wrap the rendered snapshot SQL and split its TSV lines into columns. Example for
the session table (`{{snapshot_server}}` is the rendered `snapshot_server.sql`):

```sql
DELETE FROM `valify-cloud.journey.journey_session_weekly` WHERE week = DATE(@start_day);
INSERT INTO `valify-cloud.journey.journey_session_weekly`
SELECT DATE(f[OFFSET(2)]), f[OFFSET(0)], f[OFFSET(1)],
  f[OFFSET(3)] = 'true', f[OFFSET(4)], f[OFFSET(5)] = 'true', f[OFFSET(6)], f[OFFSET(7)], f[OFFSET(8)],
  f[OFFSET(9)] = 'true', f[OFFSET(10)] = 'true',
  f[OFFSET(11)], f[OFFSET(12)], f[OFFSET(13)], f[OFFSET(14)], f[OFFSET(15)], f[OFFSET(16)], f[OFFSET(17)],
  f[OFFSET(18)], f[OFFSET(19)], f[OFFSET(20)], f[OFFSET(21)], f[OFFSET(22)], f[OFFSET(23)], f[OFFSET(24)],
  CAST(f[OFFSET(25)] AS INT64)
FROM ({{snapshot_server}}) s, UNNEST(SPLIT(s.sig, '\n')) line, UNNEST([SPLIT(line, '\t')]) f
WHERE DATE(f[OFFSET(2)]) = DATE(@start_day);
```

The other tables follow the same pattern:

| Table | Source query | Column of TSV text | Fields |
|---|---|---|---|
| `journey_call_weekly` | `snapshot_timing.sql` | `dur` | env, bundle, week, seq, svc, bucket_s, n |
| `journey_bundle_client_weekly` | `snapshot_timing.sql` | `clients` | env, bundle, org, n (week = `@start_day`) |
| `journey_app_weekly` | `snapshot_app.sql` (`body`, by `section`) and `snapshot_ocrstop.sql` (`body`, section `ocrstop`) | `body` | env, bundle, week, then the other fields into `fields`, last field `n` |

Cost: the source tables are not partitioned, so one weekly refresh scans what one snapshot run
scans, about 44.8 GB (`docs/journey/BQ-LOG.md`). The page then reads only the summary tables:
12 weeks of grouped rows, a few MB.

Needs, before the first run (Engineering):
1. A dataset for the tables and a service account with write access to it only.
2. The tables, from `summary_create.sql`.
3. A weekly scheduled run of the four inserts (BigQuery scheduled queries or the snapshot script).
4. A backfill of the last 12 weeks, one week at a time.
5. `JOURNEY_SOURCE=summary` and `JOURNEY_PRODUCT_BUNDLES` on the Vercel project.
