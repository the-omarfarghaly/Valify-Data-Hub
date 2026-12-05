-- Journey snapshot: timing (spec A16, A17). READ-ONLY. No business rule is applied here.
-- Params: same as snapshot_server.sql (@start_day, @end_day).
-- Output: up to 20 rows (part, dur, clients, still_open). clients and still_open repeat on every row; read them once.
--   dur: env, bundle, week, seq, svc, bucket_s, n
--        Step time per service in a session: first call start to last call end (spec A16), binned in
--        seconds. bucket_s is the lower edge of the bin. Medians are read from the bins as a range.
--   clients: env, bundle, org, n   Client (organization) of each bundle, with session count. Real
--        names: the snapshot script writes them only to the git-ignored names file (decision D-05).
--   still_open: env, n   Sessions not complete-success with a call in the 10 minutes before this
--        query ran (spec 3.4, decision D-01). They are left out of the outcome bar.
WITH bs AS (
  SELECT environment AS env, CAST(session_id AS STRING) AS sid, bundle_name AS bundle, organization_name AS org,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC') AS created,
    (is_complete = 'True' AND status = 'True') AS ok
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE SUBSTR(time, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 1 DAY)) AND @end_day
  QUALIFY ROW_NUMBER() OVER (PARTITION BY environment, session_id ORDER BY status DESC) = 1
),
bsw AS (
  SELECT *, DATE_TRUNC(DATE(created, 'Africa/Cairo'), WEEK(MONDAY)) AS week
  FROM bs WHERE DATE(created, 'Africa/Cairo') >= DATE(@start_day)
),
t AS (
  SELECT environment AS env, bundle_session_id AS sid, service_name AS svc,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC') AS ts,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(last_updated, 1, 19), 'UTC') AS te
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE SUBSTR(time, 1, 10) BETWEEN FORMAT_DATE('%F', DATE_SUB(DATE(@start_day), INTERVAL 1 DAY))
                                AND FORMAT_DATE('%F', DATE_ADD(DATE(@end_day), INTERVAL 7 DAY))
),
per_svc AS (
  SELECT env, sid, svc, MIN(ts) AS t0, MAX(te) AS t1 FROM t GROUP BY env, sid, svc
),
per_sess AS (
  SELECT env, sid, STRING_AGG(svc, '>' ORDER BY t0, svc) AS seq, MAX(t1) AS last_end
  FROM per_svc GROUP BY env, sid
),
dur AS (
  SELECT
    CONCAT(b.env, '\t', b.bundle, '\t', CAST(b.week AS STRING), '\t', p.seq, '\t', ps.svc, '\t',
      CAST(CASE
        WHEN d < 1 THEN 0 WHEN d < 2 THEN 1 WHEN d < 3 THEN 2 WHEN d < 5 THEN 3 WHEN d < 8 THEN 5 WHEN d < 13 THEN 8
        WHEN d < 20 THEN 13 WHEN d < 30 THEN 20 WHEN d < 45 THEN 30 WHEN d < 60 THEN 45 WHEN d < 90 THEN 60
        WHEN d < 120 THEN 90 WHEN d < 180 THEN 120 WHEN d < 300 THEN 180 WHEN d < 600 THEN 300 WHEN d < 1200 THEN 600
        ELSE 1200 END AS STRING)) AS k,
    COUNT(*) AS n
  FROM (SELECT env, sid, svc, TIMESTAMP_DIFF(t1, t0, SECOND) AS d FROM per_svc) ps
  JOIN per_sess p ON p.env = ps.env AND p.sid = ps.sid
  JOIN bsw b ON b.env = ps.env AND b.sid = ps.sid
  WHERE ps.d IS NOT NULL
  GROUP BY k
),
still_open AS (
  SELECT b.env, COUNT(*) AS n
  FROM bsw b JOIN per_sess p ON p.env = b.env AND p.sid = b.sid
  WHERE NOT b.ok AND p.last_end > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 10 MINUTE)
  GROUP BY b.env
)
-- dur is split into parts so no single value is too large to return; the other columns repeat on every row.
SELECT
  part, dur,
  (SELECT STRING_AGG(CONCAT(env, '\t', bundle, '\t', IFNULL(org, ''), '\t', CAST(n AS STRING)), '\n')
     FROM (SELECT env, bundle, org, COUNT(*) AS n FROM bsw GROUP BY env, bundle, org)) AS clients,
  (SELECT IFNULL(STRING_AGG(CONCAT(env, '\t', CAST(n AS STRING)), '\n'), '') FROM still_open) AS still_open
FROM (SELECT MOD(ABS(FARM_FINGERPRINT(k)), 20) AS part, STRING_AGG(CONCAT(k, '\t', CAST(n AS STRING)), '\n') AS dur FROM dur GROUP BY part)
ORDER BY part
