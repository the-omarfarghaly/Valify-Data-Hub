-- Journey page read from the summary tables (decision D-07, D-16). READ-ONLY.
-- Params: @env (production or stage), @first_week, @last_week (Mondays, DATE strings).
-- Returns the grouped rows of all four tables as (section, fields, n); lib/data/journey.ts turns
-- them into the same raw rows the snapshot script uses, then into the page data.
SELECT 'sig' AS section,
  [env, bundle, CAST(week AS STRING), CAST(in_spec AS STRING), state, CAST(started AS STRING), IFNULL(platform, ''),
   IFNULL(seq, ''), IFNULL(multi, ''), CAST(any_back AS STRING), CAST(ocr_ok AS STRING),
   IFNULL(lsvc, ''), IFNULL(lok, ''), IFNULL(lcode, ''), IFNULL(lempty, ''), IFNULL(ls, ''), IFNULL(sim, ''), IFNULL(dv, ''),
   IFNULL(im, ''), IFNULL(hr, ''), IFNULL(fdv, ''), IFNULL(bdv, ''), IFNULL(ex, ''), IFNULL(otpv, ''), IFNULL(lside, '')] AS fields,
  n
FROM `valify-cloud.journey.journey_session_weekly`
WHERE env = @env AND week BETWEEN DATE(@first_week) AND DATE(@last_week)
UNION ALL
SELECT 'dur', [env, bundle, CAST(week AS STRING), IFNULL(seq, ''), IFNULL(svc, ''), IFNULL(bucket_s, '')], n
FROM `valify-cloud.journey.journey_call_weekly`
WHERE env = @env AND week BETWEEN DATE(@first_week) AND DATE(@last_week)
UNION ALL
SELECT CONCAT('app:', section), ARRAY_CONCAT([env, bundle, CAST(week AS STRING)], fields), n
FROM `valify-cloud.journey.journey_app_weekly`
WHERE env = @env AND week BETWEEN DATE(@first_week) AND DATE(@last_week)
UNION ALL
SELECT 'client', [env, bundle, IFNULL(org, '')], SUM(n)
FROM `valify-cloud.journey.journey_bundle_client_weekly`
WHERE env = @env AND week BETWEEN DATE(@first_week) AND DATE(@last_week)
GROUP BY env, bundle, org
