-- Journey snapshot: server data (sessions and calls). READ-ONLY.
-- Source of the rules: docs/Journey_Data_Spec.md. This query applies NO business rule: it only
-- extracts raw facts per session and groups identical ones with a count. Classification
-- (outcome, end reason, retry, expected order, product) happens in lib/journey/classify.ts.
--
-- Params (STRING, YYYY-MM-DD):
--   @start_day  first Monday of the snapshot (Cairo calendar day)
--   @end_day    last UTC day of session creation kept (covers the spec window for reconciliation)
--   @spec_from, @spec_to  UTC days of the spec window, flagged per session for reconciliation
--
-- Output: up to 50 rows (part, sig); sig is TSV text, one line per group, tab separated.
--   sig: env, bundle, week, in_spec, state, started, platform, seq, multi,
--        any_back, ocr_ok, lsvc, lok, lcode, lempty, ls, sim, dv, im, hr, fdv, bdv, ex, otpv, lside, n
-- Timing (durations, still-open sessions) and the bundle to client map are in snapshot_timing.sql:
-- organization_name and last_updated would push this
-- query past the 20 GB per-query budget. Cost: see docs/journey/BQ-LOG.md. The source tables are not
-- partitioned, so the date window does not change the bytes.
WITH bs AS (
  SELECT
    environment AS env,
    CAST(session_id AS STRING) AS sid,
    bundle_session_id AS bsid,
    bundle_name AS bundle,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC') AS created,
    SUBSTR(time, 1, 10) AS utc_day,
    CASE
      WHEN is_ended = 'False' THEN 'open'
      WHEN is_complete = 'True' AND status = 'True' THEN 'complete_success'
      WHEN is_complete = 'True' THEN 'complete_failed'
      ELSE 'ended_not_complete'
    END AS state
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE SUBSTR(time, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 1 DAY)) AND @end_day
  -- Spec 3.1: duplicate rows exist (255 in 90 days); keep one row per session, preferring the most
  -- final state. last_updated is not read here to stay under the byte budget.
  QUALIFY ROW_NUMBER() OVER (PARTITION BY environment, session_id
    ORDER BY CASE WHEN is_ended = 'False' THEN 1 ELSE 0 END, is_complete DESC, status DESC) = 1
),
bsw AS (
  SELECT *,
    DATE_TRUNC(DATE(created, 'Africa/Cairo'), WEEK(MONDAY)) AS week,
    utc_day BETWEEN @spec_from AND @spec_to AS in_spec
  FROM bs
  WHERE DATE(created, 'Africa/Cairo') >= DATE(@start_day)
),
t AS (
  SELECT
    environment AS env,
    bundle_session_id AS sid,
    service_name AS svc,
    status AS ok,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC') AS ts,
    REGEXP_EXTRACT(error_codes, r'^"?\s*(\d{3,5})') AS code,
    -- Spec 3.7 class 3 inputs (empty liveness): v2, service_version 3, failed, no code, no ml_errors.
    (service_name = 'liveness_detection' AND api_version = 'v2' AND service_version = '3'
      AND status = false AND error_codes = '{}' AND ml_errors = '{}') AS empty_liveness,
    LOWER(JSON_VALUE(meta_data, '$.liveness_status')) AS ls,
    LOWER(JSON_VALUE(meta_data, '$.is_similar')) AS sim,
    JSON_VALUE(ml_errors, '$.core_bridge.outcome') AS dv,
    LOWER(JSON_VALUE(meta_data, '$.is_match')) AS im,
    LOWER(JSON_VALUE(meta_data, '$.historical_result')) AS hr,
    LOWER(JSON_VALUE(meta_data, '$.front_data_validity')) AS fdv,
    LOWER(JSON_VALUE(meta_data, '$.back_data_validity')) AS bdv,
    LOWER(JSON_VALUE(meta_data, '$.expired')) AS ex,
    LOWER(JSON_VALUE(ARRAY_REVERSE(JSON_QUERY_ARRAY(meta_data, '$.attempts'))[SAFE_OFFSET(0)], '$.verified')) AS otpv,
    -- Spec 3.5: OCR side from the image URLs.
    CASE
      WHEN service_name NOT IN ('ocr', 'ocr_conf') THEN 'none'
      WHEN IFNULL(JSON_VALUE(meta_data, '$.front_url'), '') != '' AND IFNULL(JSON_VALUE(meta_data, '$.back_url'), '') != '' THEN 'both'
      WHEN IFNULL(JSON_VALUE(meta_data, '$.front_url'), '') != '' THEN 'front'
      WHEN IFNULL(JSON_VALUE(meta_data, '$.back_url'), '') != '' THEN 'back'
      ELSE 'none'
    END AS side
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE SUBSTR(time, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 1 DAY))
                                AND FORMAT_DATE('%F', DATE_ADD(DATE(@end_day), INTERVAL 7 DAY))
),
per_svc AS (
  SELECT env, sid, svc, MIN(ts) AS t0, COUNT(*) AS n,
    COUNTIF(side = 'front') AS f, COUNTIF(side = 'back') AS b, COUNTIF(side = 'both') AS fb, COUNTIF(side = 'none') AS nn,
    LOGICAL_OR(ok) AS any_ok
  FROM t GROUP BY env, sid, svc
),
per_sess AS (
  SELECT env, sid,
    STRING_AGG(svc, '>' ORDER BY t0, svc) AS seq,
    -- Services called more than once, with call counts per OCR side, capped at 3 (the retry rule needs only >= 2).
    IFNULL(STRING_AGG(IF(n > 1, CONCAT(svc, ':', LEAST(f, 3), ':', LEAST(b, 3), ':', LEAST(fb, 3), ':', LEAST(nn, 3)), NULL), ',' ORDER BY svc), '') AS multi,
    LOGICAL_OR(svc IN ('ocr', 'ocr_conf') AND (b > 0 OR fb > 0)) AS any_back,
    LOGICAL_OR(svc IN ('ocr', 'ocr_conf') AND any_ok) AS ocr_ok
  FROM per_svc GROUP BY env, sid
),
last_call AS (
  SELECT env, sid,
    ARRAY_AGG(STRUCT(svc, ok, code, empty_liveness, ls, sim, dv, im, hr, fdv, bdv, ex, otpv, side) ORDER BY ts DESC, svc DESC LIMIT 1)[OFFSET(0)] AS l
  FROM t GROUP BY env, sid
),
sdk AS (
  SELECT environment AS env, bundle_session_id AS bsid,
    IF(COUNT(DISTINCT device_type) > 1, 'both', ANY_VALUE(device_type)) AS platform
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE SUBSTR(created_at, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 2 DAY))
                                     AND FORMAT_DATE('%F', DATE_ADD(DATE(@end_day), INTERVAL 1 DAY))
  GROUP BY env, bsid
),
j AS (
  SELECT
    b.env, b.bundle, b.week, b.in_spec, b.state,
    p.sid IS NOT NULL AS started,
    IFNULL(s.platform, '') AS platform,
    IFNULL(p.seq, '') AS seq, IFNULL(p.multi, '') AS multi,
    IFNULL(p.any_back, false) AS any_back, IFNULL(p.ocr_ok, false) AS ocr_ok,
    -- Last-call facts only matter for sessions that did not end complete-success.
    IF(b.state = 'complete_success', NULL, lc.l) AS l
  FROM bsw b
  LEFT JOIN per_sess p ON p.env = b.env AND p.sid = b.sid
  LEFT JOIN last_call lc ON lc.env = b.env AND lc.sid = b.sid
  LEFT JOIN sdk s ON s.env = b.env AND s.bsid = b.bsid
),
sig AS (
  SELECT
    CONCAT(env, '\t', bundle, '\t', CAST(week AS STRING), '\t', CAST(in_spec AS STRING), '\t', state, '\t',
      CAST(started AS STRING), '\t', platform, '\t', seq, '\t', multi, '\t',
      CAST(any_back AS STRING), '\t', CAST(ocr_ok AS STRING), '\t',
      IFNULL(l.svc, ''), '\t', IFNULL(CAST(l.ok AS STRING), ''), '\t', IFNULL(l.code, ''), '\t', IFNULL(CAST(l.empty_liveness AS STRING), ''), '\t',
      IFNULL(l.ls, ''), '\t', IFNULL(l.sim, ''), '\t', IFNULL(l.dv, ''), '\t', IFNULL(l.im, ''), '\t', IFNULL(l.hr, ''), '\t',
      IFNULL(l.fdv, ''), '\t', IFNULL(l.bdv, ''), '\t', IFNULL(l.ex, ''), '\t', IFNULL(l.otpv, ''), '\t', IFNULL(l.side, '')) AS k,
    COUNT(*) AS n
  FROM j
  GROUP BY k
)
-- Split into parts so no single value is too large to return.
SELECT MOD(ABS(FARM_FINGERPRINT(k)), 50) AS part, STRING_AGG(CONCAT(k, '\t', CAST(n AS STRING)), '\n') AS sig
FROM sig GROUP BY part ORDER BY part
