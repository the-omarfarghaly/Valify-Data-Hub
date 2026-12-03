-- Journey snapshot: app data from the mobile SDK (spec 4.2, S1 to S10). READ-ONLY.
-- Event keys and error code lists are copied from the spec's tested queries Q9 and Q10. The query
-- outputs flags; the classes (exit type, struggle, no-call sub-class) are decided in
-- lib/journey/classify.ts. Device IDs are hashed inside the query and never output: only counts leave.
--
-- Params (STRING, YYYY-MM-DD): @start_day (first Monday, Cairo), @end_day (last UTC day of session
-- creation kept), @data_end (last UTC day with data, for the 7-day follow-up), @spec_from, @spec_to.
--
-- Output: rows of (section, part, body). body is TSV, one line per group, last field = count.
--   logs:    env, bundle, week, service, platform, ok, user_exit, err_exit, quality_sig, sys_err, block_err,
--            quality_err, has_actions, last_screen, n          (one SDK log = one run of one SDK screen flow)
--   screens: env, bundle, week, service, platform, screen, n  (logs that reached the screen)
--   nocall:  env, bundle, week, has_log, gate, sys, user_exit, has_actions, n   (sessions with no call, S6, S7)
--   back:    env, bundle, week, started, state, followup_complete, next_7d, next_ok, dev_over_20, n   (S8)
--   lexit:   env, bundle, week, platform, last_key, last_screen, secs_bucket, n   (S9)
--   ocrstop: env, bundle, week, in_spec, ok, ocr_ok, has_device, gap_bucket, next_first_ocr, n   (S10, T1)
WITH bs AS (
  SELECT environment AS env, CAST(session_id AS STRING) AS sid, bundle_session_id AS bsid,
    bundle_name AS bundle, organization_name AS org,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC') AS created,
    SUBSTR(time, 1, 10) AS utc_day,
    CASE
      WHEN is_ended = 'False' THEN 'open'
      WHEN is_complete = 'True' AND status = 'True' THEN 'complete_success'
      WHEN is_complete = 'True' THEN 'complete_failed'
      ELSE 'ended_not_complete'
    END AS state
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE SUBSTR(time, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 1 DAY)) AND @data_end
  QUALIFY ROW_NUMBER() OVER (PARTITION BY environment, session_id
    ORDER BY CASE WHEN is_ended = 'False' THEN 1 ELSE 0 END, is_complete DESC, status DESC) = 1
),
bsw AS (
  SELECT *, DATE_TRUNC(DATE(created, 'Africa/Cairo'), WEEK(MONDAY)) AS week,
    utc_day BETWEEN @spec_from AND @spec_to AS in_spec,
    -- Kept in the page window (creation up to @end_day); later sessions are only used as "next session".
    (DATE(created, 'Africa/Cairo') >= DATE(@start_day) AND utc_day <= @end_day) AS in_window
  FROM bs WHERE DATE(created, 'Africa/Cairo') >= DATE(@start_day)
),
t AS (
  SELECT environment AS env, bundle_session_id AS sid, service_name AS svc, status AS ok,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC') AS ts
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE SUBSTR(time, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 1 DAY))
                                AND FORMAT_DATE('%F', DATE_ADD(DATE(@data_end), INTERVAL 1 DAY))
),
calls AS (
  SELECT env, sid,
    ARRAY_AGG(svc ORDER BY ts, svc LIMIT 1)[OFFSET(0)] AS first_svc,
    MAX(IF(svc IN ('ocr', 'ocr_conf'), ts, NULL)) AS ocr_last_start,
    MIN(IF(svc NOT IN ('ocr', 'ocr_conf'), ts, NULL)) AS other_start,
    LOGICAL_OR(svc IN ('ocr', 'ocr_conf') AND ok) AS ocr_ok
  FROM t GROUP BY env, sid
),
lg AS (
  SELECT environment AS env, CAST(event_log_id AS STRING) AS lid, bundle_session_id AS bsid,
    device_type AS platform, service, TO_HEX(SHA256(device_id)) AS dev
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE SUBSTR(created_at, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 2 DAY))
                                     AND FORMAT_DATE('%F', DATE_ADD(DATE(@data_end), INTERVAL 1 DAY))
),
ac AS (
  SELECT environment AS env, sdk_event_log_id AS lid, key, screen, timestamp AS ts, event_action_id AS aid
  FROM `valify-cloud.valifyanalytics.public_sdkeventaction`
  WHERE timestamp >= TIMESTAMP(DATE_SUB(DATE(@start_day), INTERVAL 2 DAY))
    AND timestamp < TIMESTAMP(DATE_ADD(DATE(@data_end), INTERVAL 2 DAY))
),
er AS (
  SELECT environment AS env, sdk_event_log_id AS lid, code
  FROM `valify-cloud.valifyanalytics.public_sdkeventerror`
  WHERE timestamp >= TIMESTAMP(DATE_SUB(DATE(@start_day), INTERVAL 2 DAY))
    AND timestamp < TIMESTAMP(DATE_ADD(DATE(@data_end), INTERVAL 2 DAY))
),
ac_log AS (
  SELECT env, lid,
    LOGICAL_OR(key = 'valify_SuccessExitSDK') AS ok,
    LOGICAL_OR(key = 'valify_ExitDialogExit') AS user_exit,
    LOGICAL_OR(key IN ('valify_ErrorExitSDK', 'valify_ForceExitSDK')) AS err_exit,
    LOGICAL_OR(key IN ('valify_ManualCaptureEnabled', 'valify_ManualCaptureRetry', 'valify_ErrorRescan',
      'valify_ActionFailed', 'valify_SecondChanceFallback', 'valify_ShowErrorDialog')) AS quality_sig,
    -- Q11: last screen ignoring exit events, ties ordered by event_action_id.
    ARRAY_AGG(IF(key IN ('valify_SuccessExitSDK', 'valify_ErrorExitSDK', 'valify_ForceExitSDK', 'valify_ExitDialogExit'), NULL, screen)
      IGNORE NULLS ORDER BY ts DESC, aid DESC LIMIT 1)[SAFE_OFFSET(0)] AS last_screen,
    ARRAY_AGG(DISTINCT screen IGNORE NULLS) AS screens
  FROM ac GROUP BY env, lid
),
er_log AS (
  SELECT env, lid,
    LOGICAL_OR(code IN ('7001', '7002', '7005', '7012', '5015', '4001', '7009', '7103', '400')) AS sys_err,
    LOGICAL_OR(code IN ('5002', '5001', '5039', '5010', '7004', '7003', '7006', '7008')) AS block_err,
    LOGICAL_OR(code IN ('4201', '4004', '4204', '4205', '7101')) AS quality_err
  FROM er GROUP BY env, lid
),
logs AS (
  SELECT b.env, b.bundle, b.week, l.service, l.platform, l.lid, l.dev,
    IFNULL(a.ok, false) AS ok, IFNULL(a.user_exit, false) AS user_exit, IFNULL(a.err_exit, false) AS err_exit,
    IFNULL(a.quality_sig, false) AS quality_sig, IFNULL(e.sys_err, false) AS sys_err,
    IFNULL(e.block_err, false) AS block_err, IFNULL(e.quality_err, false) AS quality_err,
    a.lid IS NOT NULL AS has_actions, IF(IFNULL(a.ok, false), NULL, a.last_screen) AS last_screen, a.screens
  FROM lg l
  JOIN bsw b ON b.env = l.env AND b.bsid = l.bsid AND b.in_window
  LEFT JOIN ac_log a ON a.env = l.env AND a.lid = l.lid
  LEFT JOIN er_log e ON e.env = l.env AND e.lid = l.lid
),
-- S9: liveness logs that hit ErrorExitSDK and never succeeded; the last event before the first exit.
lv AS (
  SELECT l.env, l.bundle, l.week, l.platform, l.lid FROM logs l
  WHERE l.service = 'liveness' AND NOT l.ok AND l.err_exit
),
lv_exit AS (
  SELECT a.env, a.lid, MIN(a.ts) AS exit_ts FROM ac a JOIN lv USING (env, lid)
  WHERE a.key = 'valify_ErrorExitSDK' GROUP BY a.env, a.lid
),
lv_last AS (
  SELECT lv.env, lv.bundle, lv.week, lv.platform, lv.lid, x.exit_ts,
    ARRAY_AGG(STRUCT(a.key, a.screen, a.ts) ORDER BY a.ts DESC, a.aid DESC LIMIT 1)[SAFE_OFFSET(0)] AS ev
  FROM lv JOIN lv_exit x USING (env, lid) JOIN ac a ON a.env = lv.env AND a.lid = lv.lid
  WHERE a.ts <= x.exit_ts AND a.key NOT IN ('valify_ErrorExitSDK', 'valify_ForceExitSDK')
  GROUP BY 1, 2, 3, 4, 5, 6
),
-- Sessions with their device (hashed) and next session on the same device and organization (S8, S10).
sess_dev AS (
  SELECT b.env, b.sid, b.org, b.bundle, b.week, b.in_window, b.in_spec, b.created, b.state,
    c.sid IS NOT NULL AS started, c.first_svc, c.ocr_last_start, c.other_start, IFNULL(c.ocr_ok, false) AS ocr_ok,
    d.dev
  FROM bsw b
  LEFT JOIN calls c ON c.env = b.env AND c.sid = b.sid
  LEFT JOIN (SELECT env, bsid, ANY_VALUE(dev) AS dev FROM lg GROUP BY env, bsid) d ON d.env = b.env AND d.bsid = b.bsid
),
nxt AS (
  SELECT *,
    LEAD(created) OVER w AS n_created, LEAD(state) OVER w AS n_state, LEAD(first_svc) OVER w AS n_first,
    COUNT(*) OVER (PARTITION BY env, dev, org ORDER BY UNIX_SECONDS(created) RANGE BETWEEN 1296000 PRECEDING AND 1296000 FOLLOWING) AS dev_sessions_30d
  FROM sess_dev WHERE dev IS NOT NULL
  WINDOW w AS (PARTITION BY env, dev, org ORDER BY created)
),
sec AS (
  SELECT 'logs' AS section, CONCAT(env, '\t', bundle, '\t', CAST(week AS STRING), '\t', IFNULL(service, ''), '\t', IFNULL(platform, ''), '\t',
      CAST(ok AS STRING), '\t', CAST(user_exit AS STRING), '\t', CAST(err_exit AS STRING), '\t', CAST(quality_sig AS STRING), '\t',
      CAST(sys_err AS STRING), '\t', CAST(block_err AS STRING), '\t', CAST(quality_err AS STRING), '\t', CAST(has_actions AS STRING), '\t',
      IFNULL(last_screen, '')) AS k, COUNT(*) AS n
  FROM logs GROUP BY k
  UNION ALL
  SELECT 'screens', CONCAT(env, '\t', bundle, '\t', CAST(week AS STRING), '\t', IFNULL(service, ''), '\t', IFNULL(platform, ''), '\t', s), COUNT(*)
  FROM logs, UNNEST(screens) s GROUP BY 2
  UNION ALL
  SELECT 'nocall', CONCAT(b.env, '\t', b.bundle, '\t', CAST(b.week AS STRING), '\t', CAST(g.bsid IS NOT NULL AS STRING), '\t',
      CAST(IFNULL(g.gate, false) AS STRING), '\t', CAST(IFNULL(g.sys, false) AS STRING), '\t', CAST(IFNULL(g.user_exit, false) AS STRING), '\t',
      CAST(IFNULL(g.has_actions, false) AS STRING)), COUNT(*)
  FROM bsw b
  LEFT JOIN calls c ON c.env = b.env AND c.sid = b.sid
  LEFT JOIN (
    SELECT l.env, l.bsid, LOGICAL_OR(IFNULL(e.block_err, false)) AS gate, LOGICAL_OR(IFNULL(e.sys_err, false)) AS sys,
      LOGICAL_OR(IFNULL(a.user_exit, false)) AS user_exit, LOGICAL_OR(a.lid IS NOT NULL) AS has_actions
    FROM lg l LEFT JOIN ac_log a ON a.env = l.env AND a.lid = l.lid LEFT JOIN er_log e ON e.env = l.env AND e.lid = l.lid
    GROUP BY l.env, l.bsid
  ) g ON g.env = b.env AND g.bsid = b.bsid
  WHERE b.in_window AND c.sid IS NULL
  GROUP BY 2
  UNION ALL
  SELECT 'back', CONCAT(env, '\t', bundle, '\t', CAST(week AS STRING), '\t', CAST(started AS STRING), '\t', state, '\t',
      CAST(TIMESTAMP_ADD(created, INTERVAL 7 DAY) <= TIMESTAMP(DATE_ADD(DATE(@data_end), INTERVAL 1 DAY)) AS STRING), '\t',
      CAST(IFNULL(TIMESTAMP_DIFF(n_created, created, SECOND) <= 604800, false) AS STRING), '\t',
      CAST(IFNULL(TIMESTAMP_DIFF(n_created, created, SECOND) <= 604800 AND n_state = 'complete_success', false) AS STRING), '\t',
      CAST(dev_sessions_30d > 20 AS STRING)), COUNT(*)
  FROM nxt WHERE in_window GROUP BY 2
  UNION ALL
  SELECT 'lexit', CONCAT(env, '\t', bundle, '\t', CAST(week AS STRING), '\t', IFNULL(platform, ''), '\t',
      IFNULL(ev.key, '(no event before exit)'), '\t', IFNULL(ev.screen, ''), '\t',
      CAST(CASE WHEN ev.ts IS NULL THEN -1
        ELSE (SELECT MAX(x) FROM UNNEST([0, 1, 2, 5, 10, 20, 30, 40, 60, 120]) x WHERE x <= TIMESTAMP_DIFF(exit_ts, ev.ts, SECOND)) END AS STRING)), COUNT(*)
  FROM lv_last GROUP BY 2
  UNION ALL
  -- Sessions whose first call is OCR and that never called another service (spec 6.1). The gap runs
  -- from the start of the last OCR call (last_updated is not read, to save bytes) to the next session.
  SELECT 'ocrstop', CONCAT(env, '\t', bundle, '\t', CAST(week AS STRING), '\t', CAST(in_spec AS STRING), '\t',
      CAST(state = 'complete_success' AS STRING), '\t', CAST(ocr_ok AS STRING), '\t', CAST(dev IS NOT NULL AS STRING), '\t',
      CASE
        WHEN dev IS NULL THEN ''
        WHEN n_created IS NULL OR TIMESTAMP_DIFF(n_created, ocr_last_start, SECOND) > 604800 THEN 'none_7d'
        WHEN TIMESTAMP_DIFF(n_created, ocr_last_start, SECOND) < 0 THEN 'overlap'
        WHEN TIMESTAMP_DIFF(n_created, ocr_last_start, SECOND) <= 60 THEN '0_60s'
        WHEN TIMESTAMP_DIFF(n_created, ocr_last_start, SECOND) <= 600 THEN '1_10m'
        WHEN TIMESTAMP_DIFF(n_created, ocr_last_start, SECOND) <= 3600 THEN '10_60m'
        WHEN TIMESTAMP_DIFF(n_created, ocr_last_start, SECOND) <= 86400 THEN '1_24h'
        ELSE '1_7d' END, '\t',
      CAST(IFNULL(n_first IN ('ocr', 'ocr_conf'), false) AS STRING)), COUNT(*)
  FROM (
    SELECT s.*, n.n_created, n.n_first
    FROM sess_dev s LEFT JOIN nxt n ON n.env = s.env AND n.sid = s.sid
    WHERE s.in_window AND s.first_svc IN ('ocr', 'ocr_conf') AND s.other_start IS NULL
  )
  GROUP BY 2
)
SELECT section, MOD(ABS(FARM_FINGERPRINT(k)), 10) AS part, STRING_AGG(CONCAT(k, '\t', CAST(n AS STRING)), '\n') AS body
FROM sec GROUP BY section, part ORDER BY section, part
