-- Journey summary tables (decision D-16). NOT RUN: creating tables needs a service account with
-- write access to a dataset, which this project does not have (spec 6.4).
--
-- The tables hold the same grouped weekly rows that the snapshot queries return (one row per
-- distinct set of facts, with a count), so the page reads a few MB and builds the same view
-- as the snapshot (lib/journey/build.ts). No session ID, device ID or meta_data is stored.
-- Dataset: replace `valify-cloud.journey` with the dataset Engineering creates.

CREATE TABLE IF NOT EXISTS `valify-cloud.journey.journey_session_weekly` (
  week DATE NOT NULL,            -- Monday, Cairo time
  env STRING NOT NULL,
  bundle STRING NOT NULL,
  in_spec BOOL, state STRING, started BOOL, platform STRING, seq STRING, multi STRING,
  any_back BOOL, ocr_ok BOOL,
  lsvc STRING, lok STRING, lcode STRING, lempty STRING, ls STRING, sim STRING, dv STRING, im STRING,
  hr STRING, fdv STRING, bdv STRING, ex STRING, otpv STRING, lside STRING,
  n INT64 NOT NULL
)
PARTITION BY week
CLUSTER BY env, bundle;

CREATE TABLE IF NOT EXISTS `valify-cloud.journey.journey_call_weekly` (
  week DATE NOT NULL,
  env STRING NOT NULL,
  bundle STRING NOT NULL,
  seq STRING, svc STRING, bucket_s STRING,
  n INT64 NOT NULL
)
PARTITION BY week
CLUSTER BY env, bundle;

-- App data (SDK logs) and the T1 follow-up, one row per grouped line of each section of
-- snapshot_app.sql and snapshot_ocrstop.sql. `fields` holds the line's fields after env, bundle, week.
CREATE TABLE IF NOT EXISTS `valify-cloud.journey.journey_app_weekly` (
  week DATE NOT NULL,
  env STRING NOT NULL,
  bundle STRING NOT NULL,
  section STRING NOT NULL,       -- logs, screens, nocall, back, lexit, ocrstop
  fields ARRAY<STRING>,
  n INT64 NOT NULL
)
PARTITION BY week
CLUSTER BY env, bundle, section;

-- Bundle to client (organization) per week, from snapshot_timing.sql.
CREATE TABLE IF NOT EXISTS `valify-cloud.journey.journey_bundle_client_weekly` (
  week DATE NOT NULL,
  env STRING NOT NULL,
  bundle STRING NOT NULL,
  org STRING,
  n INT64 NOT NULL
)
PARTITION BY week
CLUSTER BY env, bundle;
