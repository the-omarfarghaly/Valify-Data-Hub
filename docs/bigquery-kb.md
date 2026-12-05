# Valify BigQuery — Knowledge Base

> **Status:** Ground truth for this project. Read in full at the start of every chat. Update per the rules in `CLAUDE.md` Section 7.
> **Last validated:** Initial seed from project owner's working knowledge. Partial refresh 2026-11-24 (service inventory, `document_verification` / `biometrics` profiling). Gap analysis: `GAP_ANALYSIS.md`. **Full catalogue refresh 2026-11-29:** live schema pulled for every table and view in all three datasets; added dataset inventory, access notes, `servicesession_localized`, CDC metadata, time-format gotchas, and Section 9 (Contract Management dataset). Corrections to earlier text are marked **[Corrected 2026-11-29]**; nothing was deleted.

---

## 1. Schema

### Connection

- **Project:** `valify-cloud.valifyanalytics`
- **Location:** `europe-west1`
- **Default environment filter:** `environment = 'production'`

### Access (added 2026-11-29)

- **Tool in Claude sessions:** the Google Cloud BigQuery MCP connector. Use `execute_sql_readonly` for all analysis (SELECT only). Pass `projectId = "valify-cloud"` (queries are billed to it). `execute_sql` (writes) is not needed for analytics; do not use it.
- **Metadata tools:** `list_dataset_ids`, `list_table_ids`, `get_dataset_info`, `get_table_info` (returns column list, row count, size, partitioning, and the SQL of any view).
- **Execution limits:** synchronous wait defaults to 20 s; pass `timeoutMs` (e.g. 60000) for scans of `public_transaction`. If `jobComplete: false`, poll with `get_query_results` using the returned `jobId` and `location = europe-west1`. Max 3,000 rows returned per call; use `totalRows` and `pageToken` to page, or aggregate in SQL.
- **Cost awareness:** `public_transaction` is ~20 GB logical (30.9M rows) and `public_sdkeventaction` ~14 GB (103M rows). None of the `valifyanalytics` tables are partitioned or clustered, so every query scans every selected column in full. Select only the columns you need, never `SELECT *` over all time on these two (the user's `SELECT *` preference applies to scoped raw pulls: filter by org and date first). Use `dryRun: true` to check bytes first.
- **Always fully qualify:** `` `valify-cloud.valifyanalytics.public_transaction` `` etc.

### Dataset inventory (verified 2026-11-29; all `europe-west1`)

| Dataset | Purpose | Tables | Section |
|---|---|---|---|
| `valifyanalytics` | Raw operational data replicated from the Valify platform: journeys, service executions, API transactions, mobile SDK telemetry | 7 tables, no views | Sections 1-8 |
| `contract_management_reporting_views` | **Production** contract, billing-usage, MRR and alert data behind the Contract Management portal | 16 tables + 9 views | Section 9 |
| `contract_management_reporting_views_preprod` | Pre-production copy of the above (same names; adds `fx_rates`; has no `*_portal` tables or `problems_notifications`). **Out of scope for analysis**, same rule as sandbox | 13 tables + 9 views | Section 9 |

### Table inventory — `valifyanalytics` (verified 2026-11-29)

| Table | Rows (all envs) | Size | Grain | Date coverage (production) |
|---|---|---|---|---|
| `public_bundlesession` | 22,056,804 | 4.6 GB | one row per bundle session (a user journey) | 2019-12-02 → live |
| `public_servicesession` | 23,129,299 | 4.8 GB | one row per service execution inside a bundle session | 2019-12-02 → live |
| `public_transaction` | 30,917,828 | 20.2 GB | one row per API call / transaction (a service session can have several) | 2019-12-02 → live |
| `public_sdkeventlog` | 3,961,238 | 1.0 GB | one row per SDK run on a device | 2024-07-28 → live |
| `public_sdkeventaction` | 103,312,429 | 14.1 GB | one row per user action/screen event in an SDK run | 2023-04-20 → live |
| `public_sdkeventerror` | 2,767,763 | 0.4 GB | one row per SDK error event | 2023-04-20 → live |
| `servicesession_localized` | 19,219,340 | 3.1 GB | **stale snapshot** of `public_servicesession` with real DATETIME columns. See Table 7 | 2019-12-02 → **2026-09-16 only** |

Production scale: 85 organizations and 82 distinct bundle names in bundlesession/servicesession (84 orgs in transactions). Production = ~96% of rows; the rest is the non-production environment (see the correction below).

### Environment values **[Corrected 2026-11-29]**

The non-production value is **`'stage'`, not `'sandbox'`**. Verified in all six `public_*` tables and `servicesession_localized`: only `production` and `stage` exist. The sections below that say `'sandbox'` mean `'stage'`. CLAUDE.md's "sandbox is out of scope" therefore equals `environment = 'stage'`. Stage is large (1,261 orgs in bundlesession, mostly test accounts), so forgetting the production filter silently inflates org counts about 15x.

### Replication metadata: `datastream_metadata` (all `public_*` tables and `servicesession_localized`)

Every table carries `datastream_metadata RECORD` with three fields: `uuid` (STRING), `source_timestamp` (INTEGER), `is_deleted` (BOOLEAN). The `public_` prefix and these fields indicate the tables are replicated from the platform's Postgres `public` schema by Google Datastream (inference from naming; not confirmed with engineering).
- **`is_deleted` is `false` on 100% of rows** in bundlesession (22.06M), servicesession (23.13M) and transaction (30.92M), verified 2026-11-29. No need to filter on it for those tables.
- Access nested fields with dot notation: `datastream_metadata.source_timestamp`.
- **[Corrected 2026-11-29]** In `public_sdkeventaction` (Table 5 below) `uuid`, `source_timestamp` and `is_deleted` are NOT top-level columns; they live inside `datastream_metadata`, as in every other table. The Table 5 listing is kept as written; treat those three rows as nested.

### Time-column formats (verified 2026-11-29) — read before any date filter

| Table.column | Type | Example | Note |
|---|---|---|---|
| `public_bundlesession.time` / `last_updated` | STRING | `2026-11-28 09:29:56.834089+00:00` | clean offset |
| `public_transaction.time` | STRING | `2026-11-28 18:20:48.748869+00:` | **truncated offset `+00:`**; `PARSE_TIMESTAMP` with `%Ez` returns NULL |
| `public_servicesession.time` | STRING | `2026-11-28 23:59:50.355704+00:` | same truncated offset |
| `public_sdkeventlog.created_at` | STRING | `2026-11-28 15:14:56.854063+00:00` | clean |
| `public_sdkeventlog.init_timestamp` | STRING | `2026-11-16 08:10:00+00:00` | whole seconds; can predate `created_at` by days |
| `public_sdkeventaction/error.timestamp` | TIMESTAMP | `2026-11-29 09:18:05+00` | native type |
| `servicesession_localized.time` / `last_updated` | DATETIME | `2019-12-02 13:30:46.510141` | native type, stale |

- The offset in every sample is `+00`, so the stored strings are **UTC** (partly resolves Open Question #12). Cairo is UTC+2 (UTC+3 in summer); convert before building daily reports for Egyptian stakeholders. The Contract Management dataset reports dates in `Africa/Cairo` (Section 9), so daily counts from the two datasets can differ at day boundaries.
- Safe patterns: day = `SUBSTR(time, 1, 10)` (works on all string columns); timestamp = `SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%E*S', SUBSTR(time, 1, 26), 'UTC')`.
- String dates compare correctly lexicographically (`SUBSTR(time,1,10) >= '2026-11-01'`), which avoids parsing cost for simple range filters.

### Status-flag combinations in `public_bundlesession` (production, verified 2026-11-29)

| `status` | `is_ended` | `is_complete` | Rows | Reading |
|---|---|---|---|---|
| `True` | `True` | `True` | 13,238,140 | journey finished successfully |
| `False` | `True` | `False` | 4,707,473 | ended without completing |
| `False` | `True` | `True` | 3,296,707 | ended, all steps run, but overall status false |
| `False` | `False` | `False` | 1,867 | never ended (open / abandoned) |

`status = 'True'` never occurs with `is_ended = 'False'`. `public_servicesession` production: `status = 'True'` 18,267,560 vs `'False'` 4,123,947 (81.6% true by row; not a success-rate definition, see service files). NULL status does not occur.

### Columns present in the live schema but missing from the tables below **[Corrected 2026-11-29]**

- `public_bundlesession.bundle_id` (STRING). Note: it is a STRING here but INTEGER in `public_servicesession.bundle_id` and STRING again in `public_transaction.bundle_id`. Cast when joining on it.
- `public_servicesession.bundle_name` (STRING).
- `public_servicesession` full column list = the Table 2 columns plus `bundle_name` and `datastream_metadata`.
- `public_sdkeventlog.latitude`, `longitude`, `timezone` are all **STRING** (the Table 4 listing says "various"). Cast with `SAFE_CAST(latitude AS FLOAT64)` before any geographic math.
- `datastream_metadata` on every table (see above).

### Table 1: `public_bundlesession` — User verification journeys

| Field | Type | Notes |
|---|---|---|
| session_id | INTEGER | Unique session identifier — cast required when joining to `public_transaction.bundle_session_id` (STRING) |
| bundle_session_id | STRING | Bundle session identifier |
| bundle_name | STRING | Name of the bundle |
| is_complete | STRING | Completion status |
| status | STRING | `'True'`/`'False'` — STRING, not boolean |
| is_ended | STRING | `'True'`/`'False'` — STRING, not boolean |
| organization_name | STRING | Client company name |
| environment | STRING | `'production'`/`'sandbox'` |
| time | STRING | Timestamp as string |
| last_updated | STRING | Last update timestamp |

**Gotchas:**
- Always filter `is_ended = 'True'` for completed journeys.
- Status fields are STRING `'True'`/`'False'`, NOT boolean.

### Table 2: `public_servicesession` — Individual service executions

| Field | Type | Notes |
|---|---|---|
| service_session_id | INTEGER | Unique service session ID |
| bundle_session_id | STRING | Links to bundlesession |
| service_name | STRING | Specific service executed |
| status | STRING | `'True'`/`'False'` — STRING, not boolean |
| bundle_id | INTEGER | Bundle identifier |
| organization_name | STRING | Client company name |
| environment | STRING | `'production'`/`'sandbox'` |
| time | STRING | Service execution timestamp |
| last_updated | STRING | Last update timestamp |

**Gotchas:**
- Status is STRING `'True'`/`'False'`, NOT boolean.
- **29** distinct `service_name` values in production all-time, identical in `public_servicesession` and `public_transaction` (verified 2026-11-24). The seed said 49; that figure is not supported by the data. See Open Question #8.

### Table 3: `public_transaction` — Individual API calls / transactions

| Field | Type | Notes |
|---|---|---|
| transaction_id | INTEGER | Unique transaction ID |
| bundle_id | STRING | Bundle identifier |
| bundle_name | STRING | Name of the bundle |
| time | STRING | Transaction timestamp |
| status | BOOLEAN | `true`/`false` — ACTUAL boolean, unlike other tables |
| service_name | STRING | Service executed |
| api_version | STRING | API version used |
| environment | STRING | `'production'`/`'sandbox'` |
| error_codes | STRING | API/validation errors; empty state is `{}` |
| ml_errors | STRING | ML model errors; empty state is `{}` |
| organization_name | STRING | Client company name |
| bundle_session_id | STRING | Maps to `bundlesession.session_id` |
| meta_data | STRING | Additional metadata (JSON) |
| last_updated | STRING | Last update timestamp |
| service_version | STRING | Service version |
| datastream_metadata | RECORD | Datastream information |

**Gotchas:**
- `status` is BOOLEAN (`true`/`false`), NOT STRING like the other tables. This is the single most common cause of cross-table bugs.
- Empty error state is `{}` not NULL.
- **`ml_errors` is not always an error field.** For `document_verification`, 100% of rows have a non-`{}` `ml_errors` holding a `core_bridge` object (`state`: SETTLED/FAILED, `outcome`: APPROVED/DECLINED/FAILED, `settled_at`, `reserved_at`). `ml_errors != '{}'` must not be used as a cross-service "ML error" filter. (Verified 2026-11-24.)
- **`liveness_detection`: `status = true` is NOT a liveness pass.** The verdict is `JSON_EXTRACT_SCALAR(meta_data,'$.liveness_status')`; ~21% of 90d rows are `status = true` with `liveness_status = false`. In v2.1 rows `is_similar` is a copy of `liveness_status`, not a face match. See `services/liveness_detection.md`. (Verified 2026-11-24.)
- **`document_verification`: `status = true` includes DECLINED documents.** Decision is `JSON_EXTRACT_SCALAR(ml_errors,'$.core_bridge.outcome')` (APPROVED 76.1%, DECLINED 15.5%, FAILED 8.2%, null/PENDING 0.3%); reason for failure is `$.core_bridge.failure_code`. `error_codes` is bilingual (same code in English and Arabic) and 5015 covers four different failure codes, so classify on `failure_code`. See `services/document_verification.md`. (Verified 2026-11-24.)
- `meta_data` for `biometrics` carries both liveness and face-match fields in one row: `is_similar`, `confidence`, `liveness_status`, `liveness_ml_status`, `sdk_liveness_status`, `performed_instructions[]`. (Sampled 2026-11-24.)

### Table 4: `public_sdkeventlog` — SDK session logs

| Field | Type |
|---|---|
| event_log_id | INTEGER |
| device_type, device_id, device_model, os_version, sdk_version | STRING |
| service, sdk_name | STRING |
| created_at, init_timestamp | STRING |
| bundle_session_id | STRING |
| latitude, longitude, timezone | (various) |
| environment | STRING |
| datastream_metadata | RECORD |

**Links to SDK tables via:** `CAST(event_log_id AS STRING) = sdk_event_log_id`

### Table 5: `public_sdkeventaction` — SDK user actions

| Field | Type |
|---|---|
| event_action_id | INTEGER |
| key, type | STRING |
| timestamp | TIMESTAMP |
| screen | STRING |
| environment | STRING |
| sdk_event_log_id | STRING |
| uuid | STRING |
| source_timestamp | INTEGER |
| is_deleted | BOOLEAN |
| datastream_metadata | RECORD |

**Links to `sdkeventlog` via:** `sdk_event_log_id = CAST(event_log_id AS STRING)`

### Table 6: `public_sdkeventerror` — SDK errors

| Field | Type |
|---|---|
| event_error_id | INTEGER |
| code, message | STRING |
| timestamp | TIMESTAMP |
| screen | STRING |
| environment | STRING |
| sdk_event_log_id | STRING |
| datastream_metadata | RECORD |

**Links to `sdkeventlog` via:** `sdk_event_log_id = CAST(event_log_id AS STRING)`

### Table 7: `servicesession_localized` — stale DATETIME copy of `public_servicesession` (added 2026-11-29)

Same columns as `public_servicesession` (`service_session_id` INTEGER, `bundle_session_id`, `service_name`, `status` STRING `'True'`/`'False'`, `bundle_id` INTEGER, `organization_name`, `environment`, `bundle_name`, `datastream_metadata`) except `time` and `last_updated` are **DATETIME** instead of STRING.

**Gotchas:**
- **Not live.** Created once (not named `public_`, no refresh); data stops at **2026-09-16**. 19.2M rows vs 23.1M in `public_servicesession`. Never use it for current figures.
- Its only advantage is native DATETIME, which skips the string parsing. For anything recent or reconciled, use `public_servicesession` with the string patterns above.
- Purpose and owner unknown (Open Question #19). Do not build dashboards on it.

### Which table answers which question (quick router, added 2026-11-29)

| Question | Table(s) |
|---|---|
| How many API calls / success rate of a service, error codes, ML verdicts, per-call metadata | `public_transaction` |
| How many service executions (session grain), per client or bundle | `public_servicesession` |
| How many user journeys started / completed per bundle or client | `public_bundlesession` |
| Where do mobile users drop off, device/OS/SDK version, SDK errors | `public_sdkeventlog` + `public_sdkeventaction` + `public_sdkeventerror` (join to `public_bundlesession` for the client) |
| Contracts, prices, allowed volumes, billable usage, MRR, FX, alerts | `contract_management_reporting_views` (Section 9) |
| Billing-relevant counts | Section 8 rules; `daily_usage` in Section 9 is the pre-computed billable-session table |

---

## 2. Join Rules

### `bundlesession` ↔ `servicesession`

```sql
FROM `valify-cloud.valifyanalytics.public_bundlesession` bs
JOIN `valify-cloud.valifyanalytics.public_servicesession` ss
  ON bs.bundle_session_id = ss.bundle_session_id
```

### `bundlesession` ↔ `transaction` — type cast required

```sql
FROM `valify-cloud.valifyanalytics.public_bundlesession` bs
JOIN `valify-cloud.valifyanalytics.public_transaction` t
  ON CAST(bs.session_id AS STRING) = t.bundle_session_id
```

`bs.session_id` is INTEGER; `t.bundle_session_id` is STRING. Cast required.

**Validated 2026-11-24 (liveness):** SDK liveness sessions → `bundlesession` → `transaction` via this cast matched 26,187 of 27,200 SDK sessions (96.3%). `bundlesession.bundle_session_id` is unique per row (max 1 row per id in production). Full SDK-to-transaction chain: `sdkeventlog.bundle_session_id = bs.bundle_session_id`, then `CAST(bs.session_id AS STRING) = t.bundle_session_id`.

### `servicesession` ↔ `transaction` — type cast required

```sql
FROM `valify-cloud.valifyanalytics.public_servicesession` ss
JOIN `valify-cloud.valifyanalytics.public_transaction` t
  ON CAST(ss.service_session_id AS STRING) = t.bundle_session_id
  AND ss.service_name = t.service_name
```

`ss.service_session_id` is INTEGER; `t.bundle_session_id` is STRING. Cast required.

**[Corrected 2026-12-03]** This join returns **0 matches** (tested on production, 2026-11-25: 88,910 transactions, 0 matched `service_session_id`). `t.bundle_session_id` holds the **bundle** session's `session_id` (88,212 of 88,910 matched, 99.2%). To reach a service session from a transaction, go through the bundle session:
`CAST(bs.session_id AS STRING) = t.bundle_session_id` and `ss.bundle_session_id = bs.bundle_session_id AND ss.service_name = t.service_name`.
Also: `public_bundlesession.last_updated` equals the `time` of the session's last service session, not the session end; take the end from `MAX(public_transaction.last_updated)`. See `docs/Journey_Data_Availability.md`.

### SDK tables ↔ each other

```sql
ON sdk_event_log_id = CAST(event_log_id AS STRING)
```

### `sdkeventlog` ↔ `bundlesession` — direct join, no cast

```sql
FROM `valify-cloud.valifyanalytics.public_sdkeventlog` sel
JOIN `valify-cloud.valifyanalytics.public_bundlesession` bs
  ON sel.bundle_session_id = bs.bundle_session_id
```

Both are STRING — no cast needed. Use this to attribute SDK name/version to a client (`bs.organization_name`), since `sdkeventlog` has no organization field of its own.

---

## 3. Filter Conventions

- **Environment:** Always `environment = 'production'` unless the user explicitly requests sandbox.
- **Organization name:** Use `LIKE '%org_name%'` pattern matching, not exact match. Naming variations exist in the data.
- **Completed journeys:** `is_ended = 'True'` on `public_bundlesession`.
- **Status filtering — table-dependent:**
  - `public_bundlesession`: `status = 'True'`
  - `public_servicesession`: `status = 'True'`
  - `public_transaction`: `status = true` (boolean)
- **Empty error state:** Errors are `{}` not NULL. Filter `error_codes != '{}'` to find transactions with errors.

---

## 4. Query Patterns

### Date extraction from string timestamp

```sql
SUBSTR(time, 1, 10)  -- Returns YYYY-MM-DD
EXTRACT(YEAR FROM PARSE_DATE('%Y-%m-%d', SUBSTR(time, 1, 10)))
```

### Standard raw data query template

```sql
SELECT *
FROM `valify-cloud.valifyanalytics.public_[table_name]`
WHERE environment = 'production'
  -- AND is_ended = 'True'  -- bundlesession only
ORDER BY time DESC
```

### Percentage calculations

Use `SAFE_DIVIDE` and `ROUND(..., 2)`:

```sql
ROUND(SAFE_DIVIDE(successful_count, total_count) * 100, 2) AS success_rate_pct
```

### JSON extraction fallback

`JSON_EXTRACT_SCALAR` is the first attempt. If it yields no results, fall back to string pattern matching (`LIKE` / `REGEXP_CONTAINS`) or abandon the filter path entirely. Do not silently return empty results.

---

## 5. Metric Definitions

> Per-service metric definitions are stored in `services/<service_name>.md`. Each file contains API documentation, analytical insights from transaction data, and (once confirmed) validated metric definitions.
>
> **Load rule:** When working on a specific service, read its file from `services/` in full. Do not load service files by default — only when that service is in scope.
>
> **No metric definitions have been validated yet.** Per `CLAUDE.md` Section 7, metric definitions are never auto-written. The user signs off after seeing raw samples and reasoning.

| Service | Definition file | Insights | Metrics status |
|---|---|---|---|
| ocr | [services/ocr.md](services/ocr.md) | API docs, call modes, service versions, quality flags, human validator workflow, logging gaps | not validated |
| document_verification | [services/document_verification.md](services/document_verification.md) | Outcome ladder (APPROVED 76.1% / DECLINED 15.5% / FAILED 8.2%), failure_code taxonomy, replaced Amazon `ocr`, per-session and latency | **proposed, not validated** (decision = `core_bridge.outcome = 'APPROVED'`). Open: DECLINED treatment, billing |
| ocr_conf | [services/ocr_conf.md](services/ocr_conf.md) | API docs, service version matrix, field analysis (expired/validity/manipulation/confidence), expiry two-path behavior | not validated |
| liveness_detection | [services/liveness_detection.md](services/liveness_detection.md) | version matrix, per-session and per-attempt outcomes, retries, Amazon 2026-11-10 step, SDK funnel and coverage | **validated 2026-11-24** (transaction = `status`; service/decision = `liveness_status`; grains: attempt + session). Open: no-verdict treatment |

---

## 6. SDK Reference

The SDK tables (`public_sdkeventlog`, `public_sdkeventaction`, `public_sdkeventerror`) track user behavior inside Valify's mobile SDK. Useful for funnel analysis, drop-off detection, and liveness/OCR debugging.

### Journey steps (`screen` field values)

| Step | Meaning |
|---|---|
| 0 | Initialization (session setup) |
| 1 | Host Screen (entry) |
| 2 | Terms (T&C) |
| 3 | Tutorial Screen (instructions) |
| 4a | Camera Front Side (ID front) |
| 4b | FlipID Screen (flip card) |
| 4c | Camera Back Side (ID back) |
| 5 | performOCR / combineOCR (background processing) |
| 6 | Detection Screen (liveness challenges) |
| 7 | Camera Screen (liveness, old SDK) |
| 8 | Loading/Uploading Screen (FaceMatchEvent verdict) |
| 9 | Review Data Screen (user confirms data) |

### Key actions (`key` field values)

| Action | Meaning |
|---|---|
| ForceExitSDK | System forced close |
| ErrorExitSDK | Error exit |
| ExitDialogExit | Voluntary exit by user |
| SuccessExitSDK | Passed |
| Stay | User chose to stay |
| ActionSuccess / ActionFailed | Liveness challenge result |
| FaceMatchEvent | Server face match verdict |
| ManualCaptureEnabled | Auto-capture failed, manual offered |
| SecondChanceFallback | Retry offered |

### SDK coverage and identifiers (verified 2026-11-24, liveness)

- **No user or customer reference ID** exists in `public_sdkeventlog`, `public_bundlesession`, or `public_transaction` columns. Identifiers: `bundle_session_id` (session) and `device_id` (device, not a person). `sdkeventlog` has no organization field; use the `bundlesession` join.
- `service` values in `public_sdkeventlog` (since Aug 2026): `egy_nid_ocr`, `liveness`, `egy_nid_capture`. `sdk_name`: `VIDVOCR`, `VIDVLiveness`.
- SDK telemetry only exists for clients that integrate the SDK. For liveness (90d): 12 orgs, 27,218 sessions (6.6% of liveness sessions). **Amazon_live_bundle has no SDK logs of any service; ADIB has OCR logs only.** API-only clients have no drop-off visibility.
- `public_sdkeventerror` is almost empty for liveness (11 rows, code 7008 "Front camera unavailable"). `ErrorExitSDK` and `ForceExitSDK` carry no reason.
- **[Corrected 2026-12-03]** That applies to liveness only. Across all SDK services `public_sdkeventerror` held 494,002 production rows in 90 days (2026-09-03 to 2026-12-01), mostly OCR: 7001 No Internet (387,635), 7101, 7002, 7006 Camera Access Denied, 4201, 5001, **5002 Maximum trials exceeded (2,907, never seen in `public_transaction`)**, 5039. Codes 8009, 8011, 8014, 8018 have 0 rows in any table.
- `ErrorExitSDK` / `ForceExitSDK` events are logged on Host Screen after the user has left, so "last screen" is not a drop-off measure. Use furthest milestone instead. See `services/liveness_detection.md`.
- `SuccessExitSDK` matches `liveness_status = true` in 99.97% of the dominant pattern (15,241 of 15,246 sessions).

- **Correction (2026-11-24):** `Camera Screen` is not "old SDK". Liveness on Android (all versions) runs on `Detection Screen`; iOS 3.x and 4.x run on `Camera Screen`. iOS 4.x adds `ActionSuccess` / `ActionFailed`.
- **Duplicate SDK logs:** 7.6% of liveness logs repeat another log's exact event sequence (one session had 4 identical logs for 1 API transaction). Dedupe before counting logs, runs or retries. SDK timestamps are whole seconds.
- **`public_transaction.time` ends in `+00:` (malformed offset).** `PARSE_TIMESTAMP` with `%Ez` returns NULL; use `SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%E*S', SUBSTR(time,1,26), 'UTC')`. `time` is the attempt start. Details: `services/liveness_sdk_dropoff.md`.

### SDK versions in production

- **New SDK:** Screens prefixed `valify_` (e.g. `valify_camera`).
- **Old SDK:** Lowercase screen names (e.g. `camera`).
- **French build:** French-language screen names indicate a localised build.

---

## 7. Open Questions

> Assumptions made but not validated, or anomalies flagged for future investigation. Auto-written when Claude Code makes a call it could not confirm. The user reviews and resolves periodically.

| # | Question | Source |
|---|---|---|
| 1 | ~~`bundlesession.session_id` type uncertainty~~ — **Resolved.** Confirmed INTEGER. Schema table updated. Join rule `CAST(bs.session_id AS STRING) = t.bundle_session_id` is correct. | Verified via query error + successful retry, May 2026 OCR analysis |
| 2 | `back_label` and `front_label` fields in `public_transaction.meta_data` for `ocr` are never populated (0 rows across 528K May 2026 transactions). These appear reserved for detected document type on a 4201 failure, but the OCR service does not write them. If knowing what wrong document was submitted is analytically important, this needs to be raised with the engineering team as a logging gap. | OCR May 2026 analysis |
| 3 | `is_front_digitally_manipulated` and `is_back_digitally_manipulated` appear in `ocr_conf` meta_data (service_version 1, 2, 6) but do NOT map to any documented API extra. Similarly `front_confidence` / `back_confidence` are not in any documented extra. These appear to be internal ML API response fields. **Billing spec confirms `confidence = 1.0` is the billable threshold.** Detection mechanism and exact computation still need engineering confirmation. | ocr_conf May 2026 analysis; billing spec |
| 4 | `document_verification_plus`, `advanced_confidence`, `profession_analysis`, and `document_liveness` extras have **never been activated in production.** Confirmed via JSON extraction + LIKE search across all 3,387,059 all-time ocr_conf transactions (through Jun 2026). Zero rows for `workplace`, `profession_categorization`, or any "profession"/"workplace" substring in meta_data. No bundle name references either. All four extras remain dormant. | ocr_conf May 2026 + Jun 2026 full sweep |
| 5 | `is_document_onesided` (ocr) and `is_egy_nid_ocr_onesided` (ocr_conf) are bundle-level flags referenced in the billing spec that determine whether one-sided processing is sufficient for billing. Their location in BigQuery is not yet confirmed — not found in known table schemas. Likely in `public_bundlesession` meta_data or a bundle configuration table. Must be located before billing queries can be built. | Billing spec |
| 6 | Audit status IS trackable via `auditor_email` and `auditor_note` fields buried inside `meta_data` JSON (not top-level keys). To filter audited transactions: `JSON_EXTRACT_SCALAR(meta_data, '$.auditor_email') IS NOT NULL AND JSON_EXTRACT_SCALAR(meta_data, '$.auditor_email') != ''`. As of Jun 2026: only 73 audited transactions in all of production — 72 `liveness_detection` + 1 `facial_recognition`, all from BankFAB, all `status = false`. Auditors: mahmoud.elbeheiry@lime.com.eg (~60), omar.koraiim@lime.com.eg (~12), serag-eldin.ayman@lime.com.eg (1). `auditor_note` is always empty. `validator`, `validator_uuid`, `workspace_uuid` also exist in liveness meta_data but are always empty strings — not the audit signal. | liveness_detection + all-services audit sweep, Jun 2026 |
| 7 | ~~Error code meanings undocumented~~. **Meanings resolved** (Omar, 2026-11-08): see `services/ocr.md`, "Error code reference with volumes". **Still open:** 4201 ("Incorrect or unsupported document type") is used well beyond its meaning. In the manual annotation of 1,543 failed Amazon `EGY_NID` transactions (Apr to Sep 2026, tracking sheet, not BigQuery), only 42.1% of 4201 cases were a wrong document; the rest were front submitted twice, quality failures on correct pairs, or empty input. Do not treat 4201 counts in `error_codes` as "wrong document" volume. Also open: conflicts between the new reference and the older table in `services/ocr.md` (4203 meaning; the old table's "ocr only" scope). | `Wrong Doc Analysis/amazon_failure_analysis/` (Nov 2026) |
| 8 | **Conflict with seed:** KB seed said 49 production services; BigQuery shows 29 all-time in both `public_transaction` and `public_servicesession`. Schema note corrected. Confirm whether "49" referred to something else (e.g. sandbox, or a product catalogue). | Service priority refresh, 2026-11-24 |
| 9 | `document_verification` (Amazon only, since 2026-09-03) — **partly resolved 2026-11-24:** it replaced Amazon `ocr` (ocr stops 2026-11-01; no session uses both). Error codes are 4201/4204/4004/5015 (not 50xx only), mapped to `core_bridge.failure_code`. **Still open:** no API docs; what DECLINED (15.5% of calls) is decided on and why no reason is logged; billing rule; whether 4201/UNSUPPORTED_DOCUMENT over-reaches as in ocr (OQ #7); cause of REQUEST_CANCELLED (6,015) and PENDING (1,297); passport approval drop in Nov (71.7% → 63.9%). | Document verification deep dive, 2026-11-24 |
| 18 | **document_verification billing:** the default rule (`status = true`) would bill DECLINED documents (68,473 rows, 15.5% of attempts). Confirm with finance/product whether declines are billable. | Document verification deep dive, 2026-11-24 |
| 10 | `biometrics` is a new service (first seen 2026-09-22), orgs `lime-cf`, `valify`, `Sylndr`, 1,078 transactions, 76.25% `status = true`. Appears to combine liveness + face match in one call. Not in the billing spec. | Service priority refresh, 2026-11-24 |
| 11 | Billing spec has no rule for `document_verification`, `biometrics`, `new_egy_driver_license_ocr`, `egy_passport_ocr`, `root_of_trust_outsource_person_inquiry`, `commercial_register`. Default rule (`status = true`) is assumed but unconfirmed. Also: `new_egy_driver_license_ocr` (374 → 1) and `egy_driver_license_ocr` (637 → 0) both collapsed in the last 90 days — retired or migrated? | Service priority refresh, 2026-11-24 |
| 13 | **liveness_detection, Amazon_live_bundle:** v2.1 liveness pass rate fell from ~96% to ~69% on 2026-11-10 (session-level any-pass 67.2% → 57.3%). Cause unknown: SDK release, model change, or traffic change at Amazon. Needs engineering/Amazon confirmation. | Liveness analysis, 2026-11-24 |
| 14 | **liveness_detection v2:** 143,698 rows (122,854 Amazon) are `status = false` with null `performed_instructions` and no error code. What the v2 call is and why it fails silently is unknown. | Liveness analysis, 2026-11-24 |
| 15 | **liveness_detection:** `liveness_ml_confidance` is almost never logged (158 rows in 90d). Raya rows have negative `time_taken_ms`. (The Jan 2024 `status` drop is the v1.1 launch on 2024-01-08, not a change in v1.) | Liveness analysis, 2026-11-24 |
| 16 | **liveness_detection SDK:** `ErrorExitSDK` / `ForceExitSDK` have no recorded reason; `public_sdkeventerror` is nearly empty. Drop-off cause cannot be classified from SDK data. Amazon and ADIB (88% of liveness sessions) have no liveness SDK telemetry. Confirm with engineering whether richer SDK error logging is planned. | Liveness SDK analysis, 2026-11-24 |
| 17 | **liveness_detection v2 / service_version 3:** failure follows service_version 3 (api v2 and v2.1 both 15-18% `status = true`), 0% at nine orgs and 19-77% at others. What the call is and why it returns no payload is unknown. Needs engineering. | Liveness analysis, 2026-11-24 |
| 12 | Timezone of the `time` string (UTC vs Cairo) is undocumented. All date cuts via `SUBSTR(time,1,10)` assume the string's own zone. Matters for daily reports and month boundaries. **Update 2026-11-29:** every sampled string carries a `+00` offset, so the strings are UTC. Whether the platform writes true UTC (vs. local time mislabelled `+00`) is still unconfirmed. | Gap analysis, 2026-11-24; catalogue refresh, 2026-11-29 |
| 19 | `servicesession_localized` (created ~2026-09-16, stale since) has unknown owner and purpose. Confirm whether it can be dropped or is feeding something (e.g. a Looker Studio source). | Catalogue refresh, 2026-11-29 |
| 20 | **Environment naming conflict:** earlier KB text and CLAUDE.md say `'sandbox'`; every table actually uses `'stage'`. Text corrected in Section 1; CLAUDE.md still says "Sandbox". Confirm the user is happy to treat the two as the same thing. | Catalogue refresh, 2026-11-29 |
| 21 | Contract Management dataset: `contracts_v3.payment_cycle` is NULL on all 466 rows although `v_mrr` supports Monthly/Quarterly/Bi-Annual/Annual cycles. `daily_transactions.status` logic and how `billable_sessions` is derived per service (Section 8 rules?) are not documented in the tables; the building pipeline is not in this project. Confirm with whoever owns the portal before using `billable_sessions` for invoicing. | Catalogue refresh, 2026-11-29 |
| 22 | Contract Management dataset: 379 of 459 alerts in `problems_notifications` are "Service Missing Contract" and 90 are "Client Missing Contract", meaning many production service/org pairs have sessions but no contract row. Whether that is a data-entry backlog or intended (internal/test orgs) is unknown. | Catalogue refresh, 2026-11-29 |

---

## 8. Billing Rules

> Source: Internal Valify billing specification.

### Core principle

**A successful transaction (`status = true`) does not automatically mean the session is billable.** Billing conditions vary per service and are stricter than API success for some services.

### Default rule

For all services not listed below: **billable if `status = true`.**

Services covered by default: `liveness_detection`, `egy_nid_transliteration`, `root_of_trust_iscore_person_inquiry`, `cso_validation`, `ntra_validation`, `sanction_shield`, `transliteration`, `cropper`, `otp`, `email_otp`, `sanction_shield_transliteration`, `egy_car_license_ocr`, `egy_driver_license_ocr`.

### Per-service billing conditions

| Service | Billable condition |
|---|---|
| `ocr` | Both front and back sides processed and `status = true`. See `services/ocr.md`. |
| `ocr_conf` | Both sides `status = true` + `front_data_validity = true` + `back_data_validity = true` + `confidence = 1.0` + NID similarity passes. See `services/ocr_conf.md`. |
| `facial_recognition` | `is_similar = true` |
| `passport_ocr` | `status = true` (validity ignored pending ML input) |
| UAE Resident ID | `status = true` (validity ignored pending ML input) |
| BHR ID | `status = true` (validity ignored pending ML input) |
| Travel Visa | `status = true` (validity ignored pending ML input) |

### Bill type

| Type | Rule |
|---|---|
| Per-session | The **last** transaction for the service in the session must meet the billing condition. |
| Per-bundle | **Any** transaction for the service in the bundle meeting the billing condition is sufficient. |

### One-sided bundle exceptions

- `ocr`: Bundles with `is_document_onesided = True` → only one side needs to be successful.
- `ocr_conf`: Bundles with `is_egy_nid_ocr_onesided = True` → only one side needs to be successful.

Location of these flags in BigQuery not yet confirmed. See Open Question #5.

---

## 9. Contract Management Dataset — `valify-cloud.contract_management_reporting_views`

> Added 2026-11-29. Schemas read from live metadata (`get_table_info`); view logic read from the stored view SQL. Row counts are as of that date. The environment filter does not apply here: this dataset holds production data only (the `_preprod` twin is test data, out of scope).

### What it is

The back end of Valify's **Contract Management portal**. Finance/ops enter contracts, package top-ups, FX rates and exclusions in the portal; a scheduled pipeline reads production sessions from `valifyanalytics`, turns them into daily billable usage, assigns that usage to contract entries, and computes cost and MRR (monthly recurring revenue). Use it for contract, billing-volume, revenue and alert questions. Do not rebuild these numbers from raw `public_transaction` when this dataset has them.

Pipeline state: `refresh_runs` has 4,139 runs (3,974 scheduled full refreshes, 159 rebuilds on contract save, 5 exclusion rebuilds, 1 manual). Every logged run succeeded. Check `MAX(finished_at)` in `refresh_runs` before trusting freshness. Daily tables have data through 2026-11-29.

### Concepts

- **Entry (`entry_id`)**: one row of a contract for one organization and one service. `service_type` is `original` (394 rows) or `annex` (72 rows, a top-up/extension). Top-ups can run past the contract end date and earn over their own package window.
- **Contract window** (`contract_start_date`/`contract_end_date`) vs **package window** (`package_start_date`/`package_end_date`): the package window drives MRR spread and usage consumption.
- **Deal size** = `cost_per_trx * allowed_trx` in the contract's own currency (`deal_size_orig`).
- **Fixed fee** (`is_fee = true`): no sessions; earns its monthly slice once the month starts.
- **Versioning**: `contracts_v3` is append-only. Every edit writes a new row for the same `entry_id`; `is_superseded = TRUE` marks old versions. Read through `v_contracts_current` (latest non-superseded row per `entry_id`, minus excluded clients/services), never raw `contracts_v3`, unless auditing history.
- **Usage attribution ("waterfall")**: each organization-service's daily billable sessions are poured into its entries in order: `original` first, then annexes by package start date (ties by entry creation), each up to `allowed_trx`, honoring package date windows. Implemented by the UDF `waterfall_chain` in this dataset; the result is `usage_attributed`.
- **Currencies**: `USD` (411 entry rows) and `EGP` (55). Non-USD amounts convert at the monthly average rate (`per_usd` = units of currency per 1 USD; USD = 1.0), falling back to the latest entered rate.
- **Timezone**: views use `Africa/Cairo` for "today" and for alert timestamps.
- **Exclusions**: `exclusions` (kind `client` or `service`, soft-removed via `removed_at`) hides clients/services from every `v_*` view. 5 client exclusions exist. Matching there is exact; `LIKE '%org%'` remains the right habit when filtering by organization.

### Base tables (production dataset)

| Table | Rows | Grain / purpose | Columns (type) |
|---|---|---|---|
| `contracts_v3` | 466 | Contract entries, all versions. Clustered by `organization_name, service_name` | `entry_id` STR, `organization_name` STR, `service_name` STR, `service_type` STR, `contract_start_date` DATE, `contract_end_date` DATE, `package_start_date` DATE, `package_end_date` DATE, `allowed_trx` INT, `cost_per_trx` FLOAT, `currency` STR, `legacy_cost_usd` FLOAT, `legacy_fx_per_usd` FLOAT, `is_fee` BOOL, `is_superseded` BOOL, `op_user` STR, `last_updated_at` TS, `payment_cycle` STR, `contract_comment` STR, `contract_link` STR, `service_comment` STR, `po_link` STR |
| `daily_transactions` | 43,766 | Daily **API-call** counts per org+service. Partitioned by `usage_date`, clustered by org+service. Range 2024-08-04 → live | `usage_date` DATE, `organization_name`, `service_name`, `successful_transactions` INT, `failed_transactions` INT, `total_transactions` INT, `refreshed_at` TS |
| `daily_usage` | 66,760 | Daily **session-level billable** counts per org+service. Partitioned by `usage_date`. Range 2019-12-02 → live | `usage_date` DATE, `organization_name`, `service_name`, `billable_sessions` INT, `failed_sessions` INT, `total_sessions` INT, `refreshed_at` TS |
| `usage_attributed` | 62,335 | `daily_usage` assigned to contract entries, with cost. Clustered by `entry_id, organization_name, service_name` | `usage_date` DATE, `organization_name`, `service_name`, `entry_id`, `service_type`, `sessions` INT, `currency`, `cost_per_trx_orig` FLOAT, `fx_per_usd` FLOAT, `cost_orig` FLOAT, `cost_usd` FLOAT, `refreshed_at` TS |
| `fx_rates_monthly` | 211 | Monthly FX rates entered in the portal. Edits append rows; the latest `entered_at` per currency-month wins; a `per_usd = 0` row means "deleted" | `rate_month` DATE, `currency` STR, `per_usd` FLOAT, `source` STR, `entered_by` STR, `entered_at` TS |
| `exclusions` | 5 | Excluded clients/services | `exclusion_id`, `kind`, `name`, `reason`, `added_by`, `added_at` TS, `removed_by`, `removed_at` TS |
| `alert_history` | 527 | Alert log (opened/solved), clustered by org | `organization_name`, `problem`, `problem_type`, `creation_timestamp` TS, `solve_timestamp` TS, `is_active` BOOL, `last_updated_at` TS |
| `problems_notifications` | 459 | Snapshot of alerts for the portal | same columns as `alert_history` |
| `audit_log` | 433 | Who did what in the portal | `event_time` TS, `actor` STR, `action` STR, `entity_type` STR, `organization_name` STR, `service_name` STR, `details` STR |
| `refresh_runs` | 4,139 | Pipeline run log | `run_id`, `kind`, `trigger`, `requested_by`, `started_at` TS, `finished_at` TS, `status`, `failed_step`, `error`, `bytes_processed` INT |
| `core_migrations` | 4 | Schema migration log | `id`, `applied_at` TS, `applied_by`, `details` |
| `contract_details_portal` | 243 | Portal read model: current contract details | `organization_name`, `service_name`, `contract_start_date`, `contract_end_date`, `cost_per_trx` FLOAT, `allowed_trx` FLOAT, `package_start_date`, `package_end_date`, `package_deal_size` FLOAT, `is_active` BOOL, `is_superseded` BOOL, `op_user`, `last_updated_at` TS, `entry_id`, `service_type` |
| `reporting_view_portal` | 159 | Portal read model: totals per org+service | `organization_name`, `service_name`, `total_made_trx` INT, `cost_per_trx`, `allowed_trx`, `total_cost` FLOAT, contract and package dates, `package_deal_size`, `is_active`, `last_updated_at`, `entry_id`, `service_type` |
| `mrr_view_portal` | 2,326 | Portal read model: monthly MRR | `organization_name`, `service_name`, `year` INT, `month` INT, `year_month` DATE, `mrr_value` FLOAT, `actual_mrr_value` FLOAT, `package_deal_size`, package and contract dates, `last_updated_at`, `entry_id`, `service_type` |
| `daily_transactions_stage`, `daily_usage_stage` | n/a | Staging tables, by name (not inspected). Do not query | n/a |

The three `*_portal` tables and `problems_notifications` are denormalised snapshots for the portal UI. Prefer the `v_*` views for analysis (they apply exclusions and the correct versioning).

### Views (preferred analysis layer)

| View | Grain | Columns | Logic |
|---|---|---|---|
| `v_contracts_current` | one row per live entry | `entry_id`, `organization_name`, `service_name`, `service_type`, contract and package dates, `allowed_trx`, `cost_per_trx`, `currency`, `is_fee`, `deal_size_orig`, `is_active`, `contract_status` ('upcoming'/'active'/'ended'), `created_at`, `op_user`, `last_updated_at`, `payment_cycle`, `contract_comment`, `contract_link`, `service_comment`, `po_link` | Latest version of each entry from `contracts_v3`, `is_superseded = FALSE`, excluded clients/services removed. `is_active` = today (Cairo) inside the contract window |
| `v_usage_attributed` | org + service + day + entry | `usage_date`, `organization_name`, `service_name`, `entry_id`, `service_type`, `sessions`, `currency`, `cost_per_trx_orig`, `fx_per_usd`, `cost_orig`, `cost_usd` | Runs the waterfall over `daily_usage.billable_sessions` and prices each slice at that month's FX. Table `usage_attributed` is its materialised copy |
| `v_mrr` | entry + month | `entry_id`, org, service, `service_type`, `year_month`, `year`, `month`, `currency`, `fx_month_avg_per_usd`, `is_fee`, `projected_mrr_orig/usd`, `projected_mrr_cycle_orig/usd`, `sessions`, `actual_mrr_orig/usd`, package and contract dates | Projected = deal size spread evenly over the package's months (a Jan 1 → Dec 31 package = 12 buckets). Actual = real usage cost that month (fixed fees earn their slice once the month starts). Cycle variant lands money in the first month of each payment cycle |
| `v_mrr_wide` | org + service + year | `Jan`…`Dec`, `Total` (FLOAT) | Pivot of `v_mrr.projected_mrr_usd` (projected, not actual) |
| `v_contract_usage` | one row per live entry | contract fields plus `deal_size_orig`, `deal_size_usd`, `used_sessions`, `remaining_sessions`, `usage_ratio`, `is_over_usage`, `cost_orig`, `cost_usd`, `last_usage_date`, `contract_status` | Contract vs consumption: used sessions from `usage_attributed`, money from `v_mrr` |
| `v_fx_monthly` | currency + month | `currency`, `year_month`, `avg_per_usd`, `entered_month`, `is_entered` | Latest-entry-wins per month, zero rows dropped, gaps forward-filled with the last entered rate; `is_entered = false` marks a filled-in month |
| `v_volume_breakdown` | day + org + service, tripled | `breakdown_by` ('All'/'Organization'/'Service'), `breakdown`, `usage_date`, org, service, `total_sessions`, `billable_sessions`, `failed_sessions` | `daily_usage` cross-joined with three labels so one chart control can switch grouping. **Filter on one `breakdown_by` value or you triple-count** |
| `v_alerts_current` | one row per live alert | `organization_name`, `problem`, `problem_type` | Computed alerts: Contract Approaching End (0-30 days), Package Approaching End (0-30 days), Client Missing Contract, Service Missing Contract, FX Rate Missing / Gap / Stale |
| `v_alert_center` | active alerts | `organization_name`, `problem_type`, `problem`, `opened_at_egypt` DATETIME, `last_checked_egypt` DATETIME, `days_open` | Active rows of `alert_history` in Cairo time, exclusions applied |

### Observed value domains (2026-11-29)

- `service_type`: `original`, `annex`. `currency`: `USD`, `EGP`. `exclusions.kind`: `client` only so far.
- `alert_history.problem_type` (all-time): Service Missing Contract 379, Client Missing Contract 90, Package Approaching End 48, Contract Approaching End 7, FX Rate Missing 3 (FX Gap/Stale are defined in the view but not yet logged).
- `audit_log` `entity_type/action`: SERVICE/CREATE 320, SERVICE/UPDATE 66, CONTRACT/UPDATE 13, SERVICE/DELETE 12, FX_RATE/UPDATE 9, EXCLUSION/CREATE 5, USER/CREATE 3, FX_RATE/CREATE 2, CONTRACT/DELETE 1, USER/UPDATE 1, PROFILE/UPDATE 1.
- `refresh_runs`: `kind` full / rebuild / exclude; `trigger` scheduled / contract_save / exclusions / manual; all `status = success`.

### Query patterns for this dataset

```sql
-- Current contract + consumption for a client
SELECT organization_name, service_name, service_type, contract_status,
       allowed_trx, used_sessions, remaining_sessions,
       ROUND(usage_ratio * 100, 1) AS usage_pct, is_over_usage, cost_usd
FROM `valify-cloud.contract_management_reporting_views.v_contract_usage`
WHERE organization_name LIKE '%org_name%'
ORDER BY service_name, service_type;

-- Billable vs failed sessions, last 30 days, one service across clients
SELECT organization_name,
       SUM(billable_sessions) AS billable, SUM(failed_sessions) AS failed, SUM(total_sessions) AS total
FROM `valify-cloud.contract_management_reporting_views.daily_usage`
WHERE usage_date >= DATE_SUB(CURRENT_DATE('Africa/Cairo'), INTERVAL 30 DAY)
  AND service_name = 'service_name'
GROUP BY organization_name
ORDER BY billable DESC;
```

Always put a `usage_date` filter on `daily_usage` / `daily_transactions` (date-partitioned, so it cuts cost).

### Gotchas

- **Two different "volume" notions.** `daily_transactions` counts API calls (the `public_transaction` grain); `daily_usage` counts **sessions** with a billable/failed split. They do not reconcile one-to-one (a session can have several calls, and the Section 8 billing rules apply). Use the table that matches the question and say which one was used.
- `daily_usage` goes back to 2019-12-02; `daily_transactions` only to 2024-08-04.
- `allowed_trx` is INTEGER in `contracts_v3` and the views but FLOAT in `contract_details_portal` and `reporting_view_portal`.
- `contracts_v3` contains superseded duplicates: counting its rows overstates contracts (466 rows includes old versions).
- Views show `numRows = 0` in metadata because they are views; query them to see data.
- Money is only meaningful with its `currency`; sum `*_usd` columns across clients, never `*_orig`.
- Freshness is bounded by the last successful row in `refresh_runs`.

---

## 10. Service Performance findings (added 2026-11-29, Product Pulse build)

All figures below come from queries run on 2026-11-29 against production data.

### `public_transaction.error_codes` format **[Corrected 2026-11-29]**

- Empty state is `{}` as documented. When populated, the value is **not a JSON object**. It is a JSON-quoted string: `"4201 - Incorrect document type. Please make sure..."`. Some rows carry the Arabic text with `\uXXXX` escapes instead of English (same code).
- Extract the code with `REGEXP_EXTRACT(error_codes, r'(\d{4}) - ')`. `JSON_EXTRACT_SCALAR(error_codes, '$.x')` will not work.
- The code range does not tell you who caused the failure. 4001 and 5015 are both the generic "An error occurred... contact techsupport" message, while 5045 ("National ID number is incorrect") is bad end-user input and 5034 ("Person is deceased") is a valid business outcome. A fault classification has to be per code.
- Production failures with an empty `{}` error, 2026-11-01 to 2026-11-28: 124,305 rows. Mostly `liveness_detection` (verdict, not an error; see Table 3 gotchas), then `cso_validation`, `facial_recognition`, `ntra_validation`, `biometrics`. These failures carry no reason.

Error codes on production failures, 2026-11-01 to 2026-11-28:

| Code | English message (start) | Failed calls | Services |
|---|---|---|---|
| (empty) | none | 124,305 | liveness_detection, cso_validation, facial_recognition, ntra_validation, biometrics, others |
| 4201 | Incorrect document type | 44,865 | ocr, document_verification, ocr_conf, passport_ocr |
| 5015 | An error occurred... contact techsupport | 11,143 | document_verification, otp, root_of_trust_iscore_person_inquiry, facial_recognition, egy_nid_transliteration, ocr_conf, email_otp, transliteration |
| 5057 | Please wait at least one minute before requesting another OTP | 4,888 | otp, email_otp |
| 4204 | Error validating extracted document details | 4,239 | document_verification, ocr, ocr_conf |
| 4205 | No face detected | 4,009 | facial_recognition, ocr, ocr_conf, biometrics, liveness_detection |
| 4001 | An error occurred... contact techsupport | 3,079 | ocr, ocr_conf, passport_ocr |
| 4004 | Text fields are not clear | 2,003 | ocr, ocr_conf, document_verification |
| 5045 | National ID number is incorrect | 1,456 | root_of_trust_iscore_person_inquiry |
| 5019 | No image found for this transaction | 1,056 | facial_recognition, biometrics |
| 5007 | Two different national IDs used | 544 | ocr, ocr_conf |
| 5071 | Too many failed attempts | 338 | otp, email_otp |
| 4301 | Please make sure the document is still valid | 251 | ocr, ocr_conf |
| 5009 | An error occurred... contact techsupport | 137 | passport_ocr, ocr_conf |
| 5032 | Person records not found | 88 | root_of_trust_iscore_person_inquiry |
| 5034 | Person is deceased | 58 | root_of_trust_iscore_person_inquiry |
| 5036 | Person has been sanctioned | 48 | root_of_trust_iscore_person_inquiry |
| 5035 | Person's information is inaccessible | 25 | root_of_trust_iscore_person_inquiry |
| 5043 / 5044 | Maximum image size / resolution exceeded | 6 / 5 | facial_recognition |
| 5033 | Person has not issued an ID document | 3 | root_of_trust_iscore_person_inquiry |
| 5008 | Incorrect image format (base64 only) | 1 | ocr |

A code appears with `status = true` almost never (8 rows in the period: 7 with 4205, 1 with 5015).

### Active production services (2026-10-25 to 2026-11-28)

17 services had production traffic: ocr, liveness_detection, document_verification, facial_recognition, egy_nid_transliteration, otp, cso_validation, root_of_trust_iscore_person_inquiry, ntra_validation, ocr_conf, sanction_shield, email_otp, cropper, transliteration, sanction_shield_transliteration, passport_ocr, biometrics. Data was current to within minutes (latest `time` 2026-11-29 09:30 UTC).

### Duration signal: `last_updated` minus `time` (candidate, not validated)

- Both parse with the safe pattern; NULL on only 4 of about 597K rows (2026-11-22 to 2026-11-28).
- Median gap per service is plausible as processing time for server-only services (cropper 50 ms, cso_validation 229 ms, otp 389 ms, ocr about 2 s, facial_recognition about 6 s), but `liveness_detection` (median 24.6 s, p95 59.9 s) and `biometrics` (median 38 s) look like they include user interaction.
- Whether `last_updated` is the response time, or can be updated later by another process, is not confirmed. See Open Question #23.
- `meta_data` carries `time_taken_ms` only for liveness_detection (78,694 of 110,516 rows) and biometrics (368 of 451).

### Query cost note

- Any query reading `meta_data` or `ml_errors` on `public_transaction` scans about 16 GB even with a 7-day `time` filter (the table is not partitioned). The same query without them scans about 1.8 to 2.1 GB. Dashboards must not read `meta_data` on a schedule.
- **[Corrected 2026-11-30]** Only `meta_data` is expensive. Dry runs on 2026-11-30: `meta_data` alone 13.7 GB; `ml_errors` alone 0.23 GB. The Failures page columns (`environment`, `time`, `status`, `error_codes`, `ml_errors`, `organization_name`, `service_name`) scan 2.66 GB, and 2.43 GB without `ml_errors`, whatever the date range. Reading `ml_errors` on a schedule is fine under the 5 GiB cap; `meta_data` is not.
- `ml_errors` for `root_of_trust_iscore_person_inquiry` contains national ID numbers in the message text. Never return the raw text to a page; return only flags (for example whether it contains `IScore Interface Error`).

### `contract_management_reporting_views.daily_transactions` vs `public_transaction`

- `usage_date` is a **Cairo** date. With raw rows bucketed by `DATE(ts, 'Africa/Cairo')`, 10 of 17 services match exactly for 2026-11-22 to 2026-11-28. The other 7 (ocr, liveness_detection, facial_recognition, ntra_validation, otp, cso_validation, email_otp) are lower in `daily_transactions` by 11 to 115 calls per week. Cause unconfirmed (possibly the client exclusions). See Open Question #24.
- `daily_transactions` has no error codes, versions or client detail beyond organization, so it cannot answer "whose fault".

### `time` has a third format **[Corrected 2026-11-29]**

- Some `public_transaction.time` values are whole seconds with a full offset: `2026-11-19 20:19:35+00:00` (transaction 29665003). The "safe" pattern in Section 1, `SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%E*S', SUBSTR(time,1,26), 'UTC')`, returns NULL for it and silently drops the row.
- Pattern that parses all formats seen (drops sub-second precision, fine for daily buckets): `SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC')`.
- Frequency: 1 such row in production 2026-11-14 to 2026-11-29. Rare, but it breaks exact reconciliation.

### Error codes vs the Azure DevOps wiki (2026-11-29)

- Generic core codes from the wiki are in `docs/azure-wiki-error-codes.md`. 5015 (`contact_server_admin`, "requires the tech team's input") is the only one present in `public_transaction`: 19,528 production rows, 2026-08-31 to 2026-11-28.
- 5000, 5002, 5003, 5010 and the uncoded 403 / 400 errors have 0 rows in both environments over the same 90 days. Likely rejected before a transaction row is written (unconfirmed).

### Service Performance query (approved shape pending)

The SQL used by the app is `SERVICE_PERFORMANCE_SQL` in `lib/data/service-performance.ts`. Production, 2026-11-22 to 2026-11-28 (Cairo days): 17 services. Stage: 19 services, including stage-only `tun_nid_ocr`, `lby_passport_ocr`, `dza_nid_ocr`, `commercial_register_advanced`, `tax_card`.

### Open questions added

| # | Question | Source |
|---|---|---|
| 23 | Is `public_transaction.last_updated` minus `time` the API response time? Can `last_updated` change after the response (audit, async callbacks)? Needed before showing latency. | Product Pulse, 2026-11-29 |
| 24 | Why `daily_transactions` is lower than raw production counts for 7 services after aligning to Cairo dates. | Product Pulse, 2026-11-29 |
| 25 | Fault classification for each error code (Valify system, upstream provider, end-user input, client integration, business outcome). Needs product/engineering sign-off. | Product Pulse, 2026-11-29 |

## 11. Failures page findings (added 2026-11-30, Product Pulse build)

All figures from BigQuery on 2026-11-30. Error code facts, categories and the classification rules are in `docs/error-codes.md` and `config/error-categories.ts`.

- **Extraction regex.** `^"?\s*(\d{3,5})` and `(\d{4}) - ` return the same code on every non-empty `error_codes` row, 2026-09-01 to 2026-11-30, both environments (0 disagreements). Production, all time: exactly 4 rows match neither, all `"{\"\":\"\"}"`. Legacy `ValificationErrorCodes.*` last appears on 2020-06-08.
- **Codes seen only in stage** (not in `docs/error-codes.md` Section 3): 1001 (2 rows, "Error manually entered for testing"), 4003 (1), 4008 (13), 4207 (88), 4714 (38), 5038 (25), 5053 (4). **[Corrected 2026-11-30]** 5042 is not absent: 154 stage rows (2022-11-13 to 2025-04-27). 5000 has 1 stage row (2025-08-10).
- **`document_verification` `failure_code` to public code** (rows with both, all time): UNSUPPORTED_DOCUMENT 4201, UNREADABLE_DOCUMENT 4204, OCR_ENGINE_FAILED 4004, OCR_ENGINE_UNAVAILABLE 5015, IMAGE_STORAGE_UNAVAILABLE 5015, REQUEST_CANCELLED 5015. One code per failure_code in both environments. 430 production rows have a failure_code but no code (2026-09-07 to 2026-09-11).
- **Only one client** used `document_verification` in production from 2026-09-01 to 2026-11-30.
- **Client denominator.** Production, 31 Oct to 29 Nov 2026 (Cairo days): 44 clients, no NULL or blank `organization_name`, names unique after trim and lower case.

## 12. ML internal error codes (ml_errors)

> **Source:** the ML team's wiki page "Machine Learning APIs" (Error Codes), provided by the Product Manager on 2026-11-30. Code and name copied exactly as given (including the spellings `IMAGE_SHAPE_TO0_LARGE` and `EMPTY_TRASNLITERATION_DICTIONARY_RECEIVED`). Row counts from BigQuery.

**How the counts were taken (2026-11-30):** `public_transaction`, production, `time` from 2026-09-01, `service_name != 'document_verification'` (its `ml_errors` holds `core_bridge`, not ML codes), every `"code": N` in `ml_errors` counted with `REGEXP_EXTRACT_ALL(ml_errors, r'"code":\s*(\d+)')`. No row held more than one code. Stored names differ in wording from the wiki constants (for example 7000 is stored as "General service error: ...", 703 as "Stack key error: 'type'").

| Code | Name | Production rows since 2026-09-01 | MRZ service details (wiki) |
|---|---|---|---|
| 700 | STACK_ATTRIBUTE_ERROR | 1 | MRZ service: internal code tries to use an attribute that does not exist (AttributeError). HTTP 422. Message: "stack attribute error: {err}". |
| 701 | COMMAND_NOT_FOUND | 0 |  |
| 702 | COMMAND_NOT_RECEIVED | 0 |  |
| 703 | SERVICE_KEY_ERROR | 27 | MRZ service: a dictionary key is wrong or does not exist. Message: "stack key error: {err}". |
| 704 | SERVICE_TYPE_ERROR | 0 |  |
| 705 | DOCUMENT_NOT_RECEIVED | 0 |  |
| 706 | SERVICE_ATTRIBUTE_ERROR | 0 |  |
| 707 | SERVICE_NOT_FOUND | 0 |  |
| 708 | DATA_NOT_DETECTED | 0 |  |
| 709 | TEXT_DETECTION_ERROR | 0 |  |
| 710 | TRANSLITERATION_ERROR | 0 |  |
| 711 | B64_ERROR | 0 | MRZ service: problem with the base64 input. Message: "B64 error: {err}". |
| 712 | DUMP_ERROR | 0 |  |
| 713 | BAD_REQUEST_ERROR | 0 | MRZ service: HTTP 400. Messages: "Empty response received", "No images received", "No image received", "No document_type recieved", "No data received". |
| 714 | FILE_TOO_LARGE | 0 | MRZ service: image size is over the allowed limit. HTTP 400, status_code "4000". Message: "Image size {size}MB is greater than {limit}MB". |
| 715 | IMAGE_SHAPE_TO0_LARGE | 0 | MRZ service: image dimensions are larger than expected. HTTP 400, status_code "4000". Message: "Image width {width} and height {height} are greater than expected". |
| 7000 | GENERAL_ERROR | 419 | MRZ service: a catch-all for errors that fit no other code. Message: "General error: {exc}". |
| 800 | UNMATCHED_DOCUMENT | 0 |  |
| 801 | UNMATCHED_MRZ | 56 | MRZ service: the document type found in the MRZ does not match the type sent in the request (src_label). The message is the document type found, for example "V" or "P". |
| 802 | MULTIPLE_FACES_IN_IMAGE | 0 |  |
| 803 | NO_FACE_IN_IMAGE | 5,590 |  |
| 804 | MRZ_NOT_FOUND | 777 | MRZ service: no MRZ found in the document. Message: "No MRZ was found". |
| 805 | EMPTY_STRING_RECEIVED | 0 |  |
| 806 | NO_SELFIE_RECEIVED | 0 |  |
| 807 | GREY_SCALE_IMAGE | 0 |  |
| 808 | EMPTY_TRASNLITERATION_DICTIONARY_RECEIVED | 0 |  |
| 809 | ALL_TRANSLITERATION_FIELDS_EMPTY | 0 |  |
| 810 | EMPTY_ID_CROPPER_DICTIONARY_RECEIVED | 0 |  |
| 900 | VINO_UNREACHABLE | 0 |  |
| 901 | EXPIRED_CERTIFICATE | 0 |  |
| 902 | BAD_CERTIFICATE | 0 |  |
| 903 | MODEL_NOT_LOADED | 0 |  |
| 904 | EXPIRED_GRACE_PERIOD | 0 |  |
| 905 | WRONG_INPUT_SHAPE | 0 |  |
| 906 | WRONG_VINO_NAME | 0 |  |
| 907 | DEADLINE_EXCEEDED | 0 |  |
| 816 | (no constant name) | 8 | **Not on the ML wiki page.** Meaning: "Validation failed: failed check digits". The MRZ was read, but its check digits did not validate. Source: the Product Manager, 2026-11-30 |

**Seen in production before 2026-09-01 (all time, failed rows):** 700 (9,029; passport_ocr and facial_recognition, last 2026-09-01), 704 (1; facial_recognition, 2025-10-27), 707 (2,251; egy_nid_transliteration, 2023-06-14 to 2024-01-22), 708 (9; tax_id), 800 (1,949; facial_recognition), 802 (7,998; facial_recognition and liveness_detection), 7000 in facial_recognition, liveness_detection and commercial_register. Code **6001** also appears in `ml_errors` (4 rows, egy_car_license_ocr and new_egy_car_license_ocr, under public code 4202) and is **not on the wiki page**.

**Where each code surfaces (since 2026-09-01):** 700, 703, 816 and 7000 under public 4001; 801 and 804 under 4201; 803 under 4205.

**Use on the Failures page:** see `config/error-categories.ts` (`INTERNAL_SERVICE_ERROR_ML_CODES`, `ML_DETAIL_NOTES`).

## 13. Journey page snapshot (added 2026-12-05)

- **Cost.** One snapshot refresh (`scripts/journey-snapshot.ts`, queries in `sql/journey/snapshot_*.sql`) bills about 44.76 GB. Every query is dry-run first and stopped above 20 GB. Building the page billed 47.23 GB in total. Log: `docs/journey/BQ-LOG.md`.
- **Cost drivers.** `public_transaction.meta_data` is 14.10 GB of the scan on its own. The page never reads `meta_data` or `ml_errors`; only the snapshot script does.
- **Weeks.** Monday to Sunday in Cairo time. The 2026-11-29 snapshot holds 12 weeks, 2026-09-07 to 2026-11-29.
- **Reconciliation with the spec** (`docs/journey/RECONCILIATION.md`): started sessions, Client A and the six spec 5.1 bundles match exactly. Not-started sessions are +0.73% (488,743 against 485,187), not yet explained. T1 matches apart from one extra session with SDK logs for each of Clients G and H.
- **T1 method.** The spec Q15 method (`sql/journey/snapshot_ocrstop.sql`) reproduces the spec numbers; an earlier method based on app sections did not.
