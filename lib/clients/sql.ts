/**
 * Clients Portfolio queries. Read-only, parameterized, no server-only import, so the fixture script
 * can print them (scripts/fixture-sql.ts).
 *
 * Success uses the Service Performance definition unchanged (lib/data/service-performance.ts):
 * a call is a row of public_transaction, success is `status = true`, days are Cairo calendar days
 * from CAIRO_DAY_SQL, the same expression SERVICE_PERFORMANCE_SQL uses.
 */

const TX = "`valify-cloud.valifyanalytics.public_transaction`";
const SDK_LOG = "`valify-cloud.valifyanalytics.public_sdkeventlog`";
const BUNDLE_SESSION = "`valify-cloud.valifyanalytics.public_bundlesession`";

import { CAIRO_DAY_SQL } from "@/lib/data/service-performance-types";

/**
 * One row per account name and service with calls in the previous period, the selected period or
 * the importance window. Params: @environment, @start_date, @end_date, @tier_start, @tier_end
 * (YYYY-MM-DD), @tz. Scans about 2.1 GB whatever the range (the table is not partitioned).
 */
export const CLIENTS_SQL = `
WITH bounds AS (
  SELECT
    cur_start,
    cur_end,
    DATE_SUB(cur_start, INTERVAL DATE_DIFF(cur_end, cur_start, DAY) + 1 DAY) AS prev_start,
    DATE_SUB(cur_start, INTERVAL 1 DAY) AS prev_end,
    tier_start,
    tier_end
  FROM (SELECT DATE(@start_date) AS cur_start, DATE(@end_date) AS cur_end,
               DATE(@tier_start) AS tier_start, DATE(@tier_end) AS tier_end)
),
tx AS (
  SELECT
    t.organization_name AS account,
    t.service_name AS service,
    t.status,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(t.time, 1, 19), 'UTC') AS ts,
    ${CAIRO_DAY_SQL} AS d
  FROM ${TX} t, bounds b
  WHERE t.environment = @environment
    -- Cheap string pre-filter with one day of margin, then the exact Cairo-date filter below.
    AND SUBSTR(t.time, 1, 10) BETWEEN CAST(DATE_SUB(LEAST(b.prev_start, b.tier_start), INTERVAL 1 DAY) AS STRING)
                                  AND CAST(DATE_ADD(GREATEST(b.cur_end, b.tier_end), INTERVAL 1 DAY) AS STRING)
)
SELECT
  account,
  service,
  COUNTIF(d BETWEEN cur_start AND cur_end) AS calls_current,
  COUNTIF(status AND d BETWEEN cur_start AND cur_end) AS ok_current,
  COUNTIF(d BETWEEN prev_start AND prev_end) AS calls_previous,
  COUNTIF(status AND d BETWEEN prev_start AND prev_end) AS ok_previous,
  COUNTIF(d BETWEEN tier_start AND tier_end) AS calls_tier,
  CAST(MAX(IF(d BETWEEN prev_start AND cur_end, d, NULL)) AS STRING) AS last_day,
  FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%SZ', MAX(IF(d BETWEEN prev_start AND cur_end, ts, NULL))) AS last_at
FROM tx, bounds
WHERE d BETWEEN LEAST(prev_start, tier_start) AND GREATEST(cur_end, tier_end)
GROUP BY account, service
ORDER BY account, service
`;

/**
 * Account names with at least one mobile SDK run in the importance window (UTC days).
 * public_sdkeventlog has no organization field: it joins public_bundlesession on bundle_session_id
 * (KB section 2). Params: @environment, @tier_start, @tier_end. Scans about 1.3 GB.
 */
export const INTEGRATION_SQL = `
SELECT DISTINCT bs.organization_name AS account
FROM ${SDK_LOG} sel
JOIN ${BUNDLE_SESSION} bs
  ON sel.bundle_session_id = bs.bundle_session_id AND sel.environment = bs.environment
WHERE sel.environment = @environment
  AND SUBSTR(sel.created_at, 1, 10) BETWEEN @tier_start AND @tier_end
ORDER BY account
`;

/**
 * First and last call per account name, all time, for one environment (Client Profile: last
 * transaction, and whether an ID is a known client). Params: @environment. Scans about 1.7 GB.
 */
export const LIFETIME_SQL = `
SELECT
  t.organization_name AS account,
  FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%SZ', MIN(SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(t.time, 1, 19), 'UTC'))) AS first_at,
  FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%SZ', MAX(SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(t.time, 1, 19), 'UTC'))) AS last_at
FROM ${TX} t
WHERE t.environment = @environment
GROUP BY account
ORDER BY account
`;
