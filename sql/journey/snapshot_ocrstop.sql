-- Journey snapshot: what follows a session that stopped after OCR (spec 6.1 T1, data point S10). READ-ONLY.
-- Same method as spec query Q15, for every bundle and both environments:
--   - Sessions whose first call is OCR (ocr, ocr_conf) and that never called another service.
--   - The gap runs from the END of the last OCR call (last_updated) to the first call of the next
--     session of the same organization on the same hashed device. Only sessions with a call count as
--     "next session" (Q15 joins sessions to their calls).
--   - in_spec: the first call falls in the spec window (Q15 filters on it).
-- Params (STRING, YYYY-MM-DD): @start_day, @end_day, @data_end, @spec_from, @spec_to.
-- Output: up to 10 rows (part, body); body is TSV, one line per group:
--   env, bundle, week, in_spec, ok, ocr_ok, has_device, gap_bucket, next_first_ocr, n
-- Device IDs are hashed inside the query and never leave it. Cost: see docs/journey/BQ-LOG.md.
WITH bs AS (
  SELECT
    environment AS env,
    CAST(session_id AS STRING) AS sid,
    bundle_session_id AS bsid,
    bundle_name AS bundle,
    organization_name AS org,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC') AS created,
    SUBSTR(time, 1, 10) AS utc_day,
    (is_complete = 'True' AND status = 'True') AS ok
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE SUBSTR(time, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 1 DAY)) AND @data_end
  QUALIFY ROW_NUMBER() OVER (PARTITION BY environment, session_id
    ORDER BY CASE WHEN is_ended = 'False' THEN 1 ELSE 0 END, is_complete DESC, status DESC) = 1
),
t AS (
  SELECT environment AS env, bundle_session_id AS sid, service_name AS svc, status AS ok,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC') AS ts,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(last_updated, 1, 19), 'UTC') AS te
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE SUBSTR(time, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 1 DAY))
                                AND FORMAT_DATE('%F', DATE_ADD(DATE(@data_end), INTERVAL 1 DAY))
),
s AS (
  SELECT env, sid,
    ARRAY_AGG(svc ORDER BY ts, svc LIMIT 1)[OFFSET(0)] AS first_svc,
    MIN(ts) AS t0,
    MAX(IF(svc IN ('ocr', 'ocr_conf'), te, NULL)) AS ocr_end,
    MIN(IF(svc NOT IN ('ocr', 'ocr_conf'), ts, NULL)) AS next_svc_start,
    LOGICAL_OR(svc IN ('ocr', 'ocr_conf') AND ok) AS ocr_ok
  FROM t GROUP BY env, sid
),
dev AS (
  SELECT environment AS env, bundle_session_id AS bsid, ANY_VALUE(TO_HEX(SHA256(device_id))) AS d
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE SUBSTR(created_at, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 2 DAY))
                                      AND FORMAT_DATE('%F', DATE_ADD(DATE(@data_end), INTERVAL 1 DAY))
  GROUP BY 1, 2
),
j AS (
  SELECT b.*, s.first_svc, s.t0, s.ocr_end, s.next_svc_start, s.ocr_ok, dev.d
  FROM bs b
  JOIN s ON s.env = b.env AND s.sid = b.sid
  LEFT JOIN dev ON dev.env = b.env AND dev.bsid = b.bsid
),
nxt AS (
  SELECT env, sid, LEAD(t0) OVER w AS nt0, LEAD(first_svc) OVER w AS nfirst
  FROM j WHERE d IS NOT NULL
  WINDOW w AS (PARTITION BY env, d, org ORDER BY t0)
),
base AS (
  SELECT j.*, n.nfirst, TIMESTAMP_DIFF(n.nt0, j.ocr_end, SECOND) AS gap,
    DATE_TRUNC(DATE(j.created, 'Africa/Cairo'), WEEK(MONDAY)) AS week,
    FORMAT_TIMESTAMP('%F', j.t0) BETWEEN @spec_from AND @spec_to AS in_spec
  FROM j LEFT JOIN nxt n ON n.env = j.env AND n.sid = j.sid
  WHERE j.first_svc IN ('ocr', 'ocr_conf') AND j.next_svc_start IS NULL
    AND DATE(j.created, 'Africa/Cairo') >= DATE(@start_day) AND j.utc_day <= @end_day
),
g AS (
  SELECT CONCAT(env, '\t', bundle, '\t', CAST(week AS STRING), '\t', CAST(in_spec AS STRING), '\t',
      CAST(ok AS STRING), '\t', CAST(IFNULL(ocr_ok, false) AS STRING), '\t', CAST(d IS NOT NULL AS STRING), '\t',
      CASE
        WHEN d IS NULL THEN ''
        WHEN gap IS NULL OR gap > 604800 THEN 'none_7d'
        WHEN gap < 0 THEN 'overlap'
        WHEN gap <= 60 THEN '0_60s'
        WHEN gap <= 600 THEN '1_10m'
        WHEN gap <= 3600 THEN '10_60m'
        WHEN gap <= 86400 THEN '1_24h'
        ELSE '1_7d' END, '\t',
      CAST(IFNULL(gap BETWEEN 0 AND 600 AND nfirst IN ('ocr', 'ocr_conf'), false) AS STRING)) AS k,
    COUNT(*) AS n
  FROM base GROUP BY k
)
SELECT MOD(ABS(FARM_FINGERPRINT(k)), 10) AS part, STRING_AGG(CONCAT(k, '\t', CAST(n AS STRING)), '\n') AS body
FROM g GROUP BY part ORDER BY part
