# Journey Data Availability

> **Purpose:** what the Journey page ("where do users fall out, and why") can show today from Valify's BigQuery.
> **Checked:** 2026-12-03, project `valify-cloud`, dataset `valifyanalytics`, production only. Every figure below comes from a query run on that date.
> **Windows used:** 90 days = 2026-09-03 to 2026-12-01. 30 days = 2026-11-02 to 2026-12-01. All times are UTC as stored.
> **Client names are masked.** Client A is the largest journey client (document verification, liveness, face match). Client G is the second multi-step journey client (OCR, liveness, face match).

---

## 1. Summary

1. We can show a **server-side journey for every client**: session start, the ordered services called, attempts per service, the result and error code per call, and the last call before the session stopped. End time and duration must be derived from the calls.
2. A true **cross-service funnel only works for bundles that run several services in one session** (among the 30 largest bundles: Client A, Client G and 8 others). 13 of those 30 bundles open one session per service, so their journeys cannot be joined.
3. **Not logged anywhere:** flow version, expected step list, max attempts, resume events, codes 8009, 8011, 8014 and 8018, session end time and end reason, end-user identity, network type, app version, country.
4. **"Why" is only partly answerable.** Mobile SDK telemetry gives the richest drop-off reasons but covers 9.2% of sessions (18 of 46 clients). Server data gives an error code for only 53% of failed calls.
5. Recommended abandonment rule: **10 minutes with no call**. Only 30 of 1,529,219 sessions had any call more than 10 minutes after creation.

---

## 2. Data point table

**Status key:** Available = a field holds it. Derivable = computed from fields that exist. Not available = no field or event holds it.

### A. Session level

| # | Data point | Status | Source | Coverage | Limitations |
|---|---|---|---|---|---|
| 1a | Session ID | Available | `public_bundlesession.session_id` (INT64) and `bundle_session_id` (STRING) | 100% (90 days) | 4,943,024 rows but 4,942,769 distinct IDs: 255 duplicate rows. Deduplicate. |
| 1b | Client | Available | `public_bundlesession.organization_name` | 100% | Mask on the page. |
| 1c | Bundle | Available | `public_bundlesession.bundle_name`, `bundle_id` | 100% | `bundle_id` is STRING here, INT64 in `public_servicesession`. |
| 1d | Flow version | Not available | none | 0% | `public_transaction.api_version` and `service_version` exist (100%) but describe one API call, not the flow. |
| 1e | Environment | Available | `environment` on every table | 100% | Values are `production` and `stage`. |
| 1f | Channel (SDK web, iOS, Android, API) | Derivable, partial | `public_sdkeventlog.device_type` joined on `bundle_session_id` | iOS or Android known for 9.2% of sessions with calls (139,981 of 1,529,219, 30 days) | No web SDK value exists (`device_type` is only `android` or `ios`). Sessions without SDK logs cannot be split into API vs web. |
| 2a | Session start | Available | `public_bundlesession.time` | 100% parse (90 days) | UTC string. Parse with `SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time,1,19), 'UTC')`. |
| 2b | Session end | Derivable | `MAX(public_transaction.last_updated)` per session | Sessions with at least one call | **`public_bundlesession.last_updated` is not the end.** It equals the start of the last service session, a median 4 to 5 seconds before the last call finishes. Sessions with no calls have no end. |
| 2c | Final status | Derivable, with caveats | `public_bundlesession.is_ended`, `is_complete`, `status` | 100% | No "abandoned" or "expired" value exists. "Complete" does not mean every step ran (see Risk 1). |
| 2d | In progress | Available | `is_ended = 'False'` | 1,424 of 4.94M sessions (0.03%, 90 days) | Something closes almost every session, but no end time or reason is stored. |
| 3a | Ordered services reached | Derivable | `public_transaction` ordered by `time` per session; join `CAST(bs.session_id AS STRING) = t.bundle_session_id` | 99.2% of calls match a session (tested on 2026-11-25) | Services can overlap in time (face match started before the last liveness attempt finished in a sampled session). |
| 3b | Expected services (the flow definition) | Not available | none | 0% | Can only be inferred from the most common set in successful sessions per bundle. |
| 4 | Last service reached, last completed service before it | Derivable | `public_transaction` (last `time`, last `status = true`) | Sessions with calls | "Completed" means API success. For liveness and document verification the verdict sits in `meta_data` / `ml_errors` (see Risk 5). |
| 5a | Total duration | Derivable | `MAX(t.last_updated) - bs.time` | Sessions with calls | Median 8 seconds for completed sessions because most sessions are one call. Use multi-step bundles only. |
| 5b | Active vs idle time | Derivable, Unconfirmed | Active = sum of `t.last_updated - t.time`. Idle = gaps between calls | Sessions with calls | Whether `last_updated` is the response time is unconfirmed (KB Open Question #23). Liveness calls include user time (median 24.6 s). |
| 6 | Session resumes (count, path, pause time) | Not available | none | 0% | No resume field. Codes 8011, 8014: 0 rows anywhere. Sessions are effectively over within 10 minutes. |
| 7a | Session attempts used vs max_attempts | Not available | none | 0% | No `max_attempts` field in any table. |
| 7b | 8009 MAX_ATTEMPTS_EXCEEDED | Not available | none | 0 rows, all time | Searched `public_transaction.error_codes`, `ml_errors` (all time) and `public_sdkeventerror.code` (90 days). |

### B. Service level

| # | Data point | Status | Source | Coverage | Limitations |
|---|---|---|---|---|---|
| 8a | Service start | Available | `public_servicesession.time`, or first `public_transaction.time` per service | 100% | `public_servicesession` has one row per service per session. **The KB join rule `service_session_id = t.bundle_session_id` returns 0 matches.** Join via the bundle session and `service_name`. |
| 8b | Service end, duration | Derivable | Last `public_transaction.last_updated` per service | 100% of calls parse | `public_servicesession.last_updated` is microseconds after its `time`, so it is not an end time. |
| 8c | Gap from previous service end to this start | Derivable | `LAG(last_updated)` over calls in the session | 554,197 gaps (30 days) | Median 12 s, p95 60 s, p99.9 323 s. None above 10 minutes. |
| 9a | Attempts used per service | Derivable | `COUNT(*)` of calls per session and service | 100% | **OCR counts include front and back side calls** (`ocr` 2 calls in 39% of service sessions, `ocr_conf` 2 calls in 72%). A per-side flag was not found, so OCR "attempts" are Unconfirmed. |
| 9b | Attempts allowed | Not available | none | 0% | Observed maximums suggest a cap of 3 for `document_verification` and `sanction_shield` (max 3 in 30 days). Unconfirmed. |
| 9c | 5002 EXCEEDED_TRIALS | Available, SDK only | `public_sdkeventerror.code = '5002'` | 2,907 rows (90 days) | Never appears in `public_transaction`. API-only clients hitting 5002 are invisible. |
| 10a | Result per attempt | Available | `public_transaction.status` (BOOL) | 100% | API success, not the business verdict (see Risk 5). |
| 10b | Reason or error code per attempt | Available, partial | `REGEXP_EXTRACT(error_codes, r'^"?\s*(\d{3,5})')` | 53.1% of failed calls have a code; 200,049 of 426,599 failed calls have none (90 days) | Most uncoded failures are liveness (a negative verdict, not an error). Fault owner per code is still pending (KB Open Question #25). |
| 11a | Time between attempts | Derivable | `LAG(last_updated)` within the same service | 402,325 retry gaps (30 days) | Median 24 s, p95 119 s, p99.9 406 s. |
| 11b | Time from last attempt to user leaving | Server: Not available. SDK: Derivable | SDK: last action `timestamp` to `valify_ExitDialogExit`, `valify_ErrorExitSDK` or last event | SDK sessions only (9.2%) | There is no server-side leave event. SDK timestamps are whole seconds. |
| 12a | Skipped services (8018 SERVICE_SKIPPED) | Not available | none | 0 rows | No skip key in `public_sdkeventaction` (all time) either. |
| 12b | Resume errors (8011, 8014) | Not available | none | 0 rows | Same searches as 7b. |
| 13 | Capture quality signals per attempt | Derivable, partial | SDK keys `valify_ManualCaptureEnabled`, `valify_ManualCaptureRetry`, `valify_ErrorRescan`, `valify_ActionFailed`, `valify_SecondChanceFallback`; SDK and server codes 4201, 4204, 4004, 4205, 7101 | SDK: 9.2% of sessions. Server codes: all clients | No blur, glare, lighting or "face not found" fields. `ocr` / `ocr_conf` `front_label` and `back_label` were null on all 769,846 calls (30 days). 4201 means "wrong document" in only 42.1% of reviewed cases (KB Open Question #7). |

### C. Drop-off cause and returning users

| # | Data point | Status | Source | Coverage | Limitations |
|---|---|---|---|---|---|
| 14 | Drop-off cause class | Derivable, partial | See Section 4 | SDK: 9.2% of sessions. Server: all sessions with calls | Unknown share is 40% (SDK OCR) to 76% (SDK liveness). |
| 15a | Same user returned and completed (device match) | Derivable, SDK only | `public_sdkeventlog.device_id` | 100% populated in SDK logs | A device is not a person. Shared or reset devices break the match. |
| 15b | Same user matched by national ID hash or client user reference | Not available | none | 0% | Checked every `meta_data` key for all 17 active services (7 days): no user reference or ID hash. |

### D. Context breakdowns

| # | Data point | Status | Source | Coverage | Limitations |
|---|---|---|---|---|---|
| 16a | Device model, OS version | Available, SDK only | `public_sdkeventlog.device_model`, `os_version` | 100% of 533,428 SDK logs (90 days) | SDK clients only. |
| 16b | SDK version | Available, SDK only | `public_sdkeventlog.sdk_version` | 100% of SDK logs | 18 versions for OCR on Android alone. |
| 16c | Host app version | Not available | none | 0% | |
| 16d | Network type | Not available | none | 0% | Only the error 7001 "No Internet Connection" exists (387,635 rows, 90 days). |
| 16e | Country, city | Not available | `latitude`, `longitude`, `timezone` exist but are mostly placeholders | Real coordinates on 0.2% of SDK logs. `timezone` filled on 100% of iOS logs and 0% of Android logs | iOS timezone is a weak country hint only. |
| 16f | Time of day | Derivable | `public_bundlesession.time` | 100% | Stored in UTC. Convert to `Africa/Cairo` for local hour. |
| 17a | Document type | Available, one client | `JSON_VALUE(meta_data, '$.document_type')` and `$.country` on `document_verification` | 100% of that service's calls (NATIONAL_ID / EGY 372,837; PASSPORT 23,382; 30 days) | Only one client uses this service. Reading `meta_data` scans about 16 GB per query. |
| 17b | Document type, other services | Derivable, Unconfirmed | `service_name` (for example `passport_ocr`) | 100% | That `ocr` and `ocr_conf` are always the Egyptian National ID is Unconfirmed. The SDK names its service `egy_nid_ocr`, which supports it. |

### 2.1 Attempt level vs user level

- **Attempt level: yes.** One row per call in `public_transaction`, with status, error code and timestamps. OCR side calls need a rule before they are called "attempts".
- **Service and session level: yes.** Group calls by session and service.
- **User level: no.** No end-user identifier exists. The closest proxy is `device_id`, for SDK sessions only.

### 2.2 Data quality risks that could mislead the Journey page

1. **"Complete" does not mean the whole journey ran.** In 30 days, Client A had 59,264 sessions marked complete and successful that called only document verification, and Client G had 3,116 that called only OCR. Journeys may be split across several sessions. Do not read `is_complete` as "finished all steps".
2. **Many clients run one service per session.** 13 of the 30 largest bundles had 0% multi-service sessions in 30 days. Only 10 had 25% or more (Client A 74.4%, Client G 67.0%, 8 others from 26.4% to 87.6%). A cross-service funnel for them would show nothing or mislead. Limit the funnel to bundles where multi-service sessions are common.
3. **Sessions with no calls.** 485,187 sessions in 30 days ended with no call at all; 385,393 of them belong to Client A (51.9% of its sessions). What they represent (user never started, or an integration artifact) is Unconfirmed. Showing them as drop-offs could double Client A's drop-off rate.
4. **One bundle never completes.** The bundle named "Lambda Function" had 45,556 sessions in 30 days, all "ended, not complete", although its calls succeed.
5. **API success is not the verdict.** For liveness, about 21% of `status = true` calls are a liveness fail (KB). For document verification, `status = true` includes DECLINED documents. Verdicts live in `meta_data` (about 16 GB per scan) and `ml_errors`.
6. **Session end is not stored.** `public_bundlesession.last_updated` stops at the start of the last service.
7. **Missing reasons.** 46.9% of failed calls carry no error code.
8. **Gate errors are invisible server-side.** 5002, 5001 (insufficient balance) and 5039 (quota expired) appear only in SDK errors.
9. **SDK duplicates.** 7.6% of liveness SDK logs repeat another log (KB). SDK counts in this document are per log, not deduplicated.
10. **Complete-success sessions can end on a failed call** (9,186 in 30 days, mostly liveness), and complete-failed sessions can end on a successful call (105,479). Session status does not follow from the last call alone.

---

## 3. Not available: logging needed to unlock it

| Gap | Event to add | Fields |
|---|---|---|
| Flow version, expected steps, max attempts, channel | `session_created` | `bundle_session_id`, `flow_id`, `flow_version`, `expected_services` (ordered list), `max_attempts_session`, `max_attempts_per_service` (map), `channel` (api, web_sdk, ios_sdk, android_sdk), `expires_at` |
| Session end and end reason | `session_ended` | `bundle_session_id`, `ended_at`, `end_reason` (completed, failed, expired, user_exit, max_attempts, policy_block, system_error), `last_service`, `last_error_code` |
| Resumes | `session_paused`, `session_resumed` | `bundle_session_id`, `paused_at`, `resumed_at`, `resume_path` (deep link, QR, SDK restart), `resume_count`, `error_code` (8011, 8014 when it fails) |
| Attempt number and limit | add to each transaction | `attempt_number`, `attempts_allowed`, `side` (front, back, none) |
| Skipped services | `service_skipped` | `bundle_session_id`, `service_name`, `reason`, `code` (8018) |
| Rejected requests (5002, 8009, 5000 to 5010) | write a transaction row, or a `request_rejected` event | `bundle_session_id`, `service_name`, `code`, `timestamp` |
| Capture quality | add to each OCR and liveness attempt | `quality_flags` (blur, glare, too_dark, face_not_found, multiple_faces, wrong_document, partial_document), `detected_document_type` |
| SDK exit reason | add to `valify_ErrorExitSDK` and `valify_ForceExitSDK` | `exit_reason`, `error_code` |
| Context | `public_sdkeventlog` | `host_app_version`, `network_type` (wifi, cellular, none), `country_code` (coarse, from IP server-side), `timezone` on Android |
| Web SDK | web SDK telemetry with the same event names | as above |
| Returning users | `session_created` | `client_user_reference` (client supplied), `national_id_hash` (salted hash; needs privacy and legal approval) |

---

## 4. Drop-off cause classification: feasibility and signals

### 4.1 Signals per class

| Class | Server-side signals (all clients) | SDK signals (9.2% of sessions) | Reliability |
|---|---|---|---|
| System | Last call failed with 5015 (confirmed tech error), 4001 or 5009 (same message as 5015, owner Unconfirmed) | Error codes 7001, 7002, 7005, 7012, 7009, 7103, 400, 5015, 4001 | Medium. Only 5015 has a confirmed fault owner (KB Open Question #25). SDK crashes are not logged. |
| Quality | Last service failed with 4201, 4204, 4004, 4205 or 5019, usually after 2 or more attempts | `ManualCaptureEnabled`, `ManualCaptureRetry`, `ErrorRescan`, `ActionFailed`, `SecondChanceFallback`, `ShowErrorDialog`; codes 4201, 4004, 4204, 4205, 7101 | Medium to low. 4201 is over-used (KB Open Question #7). |
| Decision | 5034 (deceased), 5036 (sanctioned), 5032 (records not found), 5007 (two IDs), 5071 (too many OTP attempts); liveness verdict false; document DECLINED (both in JSON fields) | 5002, 5001, 5039, 5010, 7004 (block or limit) | High when a code exists. "Max attempts reached" can only be inferred (all observed attempts failed at the observed cap). |
| User exit | Last call succeeded and the next expected service was never called | `valify_ExitDialogExit` (user chose to leave) | Server side cannot tell a voluntary close from an idle timeout. SDK side is reliable when the event exists. |
| Unknown | Failed with no code; session had no calls | No terminal event; `ErrorExitSDK` or `ForceExitSDK` without a code | |

### 4.2 Tested split, SDK (30 days, per SDK log, non-success logs only)

| SDK service | Non-success logs | System | Block or limit | Quality | User exit | Unknown |
|---|---|---|---|---|---|---|
| `egy_nid_ocr` | 61,586 | 13.3% | 8.9% | 10.1% | 27.9% | 39.8% |
| `liveness` | 10,653 | 0% | 0.03% | 20.8% | 3.0% | 76.3% |

For liveness, 71.7% of non-success logs end with `ErrorExitSDK` and no reason, which matches KB Open Question #16.

### 4.3 Tested split, server side (30 days, sessions marked complete but failed; 236,403 sessions in groups of 300 or more)

By the last call before the session stopped: last call succeeded 105,479; failed with no code 72,175 (68,486 of them liveness, most likely a negative verdict); 4201 30,504; 5015 8,375; 5057 4,933 (OTP wait); 4205 4,140; 4204 3,115; 4004 1,150; 4001 1,146; 5019 938; 5007 554; 5071 343; no calls 3,551.

**How reliable is the split?** Good enough to rank where people fall out and to flag obvious system errors. Not reliable as a precise "our fault vs user" percentage: the unknown share is large, the fault mapping per code is not signed off, and verdicts need the expensive `meta_data` read.

### 4.4 Abandonment definition

- **Data:** in 30 days, only 30 of 1,529,219 sessions with calls had a call more than 10 minutes after the session was created. p99 was 426 seconds, p99.9 was 580 seconds. No gap between services exceeded 10 minutes, and only 18 of 402,325 retry gaps did.
- **Recommended rule:** a session is **Abandoned** if it is not complete-success and has had no call for **10 minutes**. A session with no call 10 minutes after creation is **Not started**. Sessions younger than 10 minutes are **In progress**.
- **Unconfirmed:** whether the platform enforces a 10-minute session or token limit. The data strongly suggests one; engineering should confirm the configured value.

### 4.5 Returning users (tested, SDK only, device match)

Non-success SDK sessions from 2026-10-26 to 2026-11-24, followed for 7 days on the same `device_id` and SDK service:

| SDK service | Non-success sessions | Returned within 7 days | Succeeded within 7 days | Median minutes to success |
|---|---|---|---|---|
| `egy_nid_ocr` | 54,879 | 34,841 (63.5%) | 26,736 (48.7%) | 2 |
| `liveness` | 6,187 | 4,915 (79.4%) | 2,608 (42.2%) | 2 |

This means a large share of SDK "drop-offs" are users retrying in a new session within minutes. Treating each session as a lost user would overstate drop-off.

---

## 5. Tested SQL queries

All five were run on 2026-12-03. Bundle names in Q2 are replaced with placeholders to keep clients masked.

### Q1. Session outcome per bundle, including sessions that never made a call

Scans about 3.7 GB.

```sql
WITH bs AS (
  SELECT CAST(session_id AS STRING) AS sid, bundle_name,
         CASE
           WHEN is_ended = 'False' THEN 'open'
           WHEN is_complete = 'True' AND status = 'True' THEN 'complete_success'
           WHEN is_complete = 'True' THEN 'complete_failed'
           ELSE 'ended_not_complete'
         END AS outcome
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment = 'production'
    AND SUBSTR(time, 1, 10) BETWEEN '2026-11-02' AND '2026-12-01'
),
tx AS (
  SELECT DISTINCT bundle_session_id AS sid
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment = 'production'
    AND SUBSTR(time, 1, 10) BETWEEN '2026-11-02' AND '2026-12-08'
)
SELECT bundle_name,
       COUNT(*) AS sessions,
       COUNTIF(tx.sid IS NULL) AS no_call_made,
       COUNTIF(tx.sid IS NOT NULL AND outcome = 'complete_success') AS complete_success,
       COUNTIF(tx.sid IS NOT NULL AND outcome = 'complete_failed') AS complete_failed,
       COUNTIF(tx.sid IS NOT NULL AND outcome = 'ended_not_complete') AS ended_not_complete,
       COUNTIF(outcome = 'open') AS still_open,
       ROUND(100 * COUNTIF(tx.sid IS NOT NULL AND outcome = 'complete_success')
             / NULLIF(COUNTIF(tx.sid IS NOT NULL), 0), 1) AS pct_success_of_started
FROM bs LEFT JOIN tx USING (sid)
GROUP BY bundle_name
ORDER BY sessions DESC
LIMIT 10
```

Result (masked): Client A 742,659 sessions, 385,393 with no call, 75.5% success of started. Client G 50,410 sessions, 13,922 with no call, 79.4%. "Lambda Function" 45,556 sessions, 0% (Risk 4).

### Q2. Service reach funnel for a multi-step bundle

Scans about 2.7 GB. Success here is API success, not the verdict.

```sql
WITH tx AS (
  SELECT bundle_session_id AS sid, bundle_name, service_name, status,
         SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time, 1, 19), 'UTC') AS ts
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment = 'production'
    AND SUBSTR(time, 1, 10) BETWEEN '2026-11-02' AND '2026-12-01'
    AND bundle_name IN ('<bundle of Client G>', '<bundle of Client A>')
),
per_svc AS (
  SELECT sid, bundle_name, service_name, MIN(ts) AS first_ts, LOGICAL_OR(status) AS any_success
  FROM tx GROUP BY 1, 2, 3
),
sessions AS (SELECT bundle_name, COUNT(DISTINCT sid) AS n FROM per_svc GROUP BY 1),
step_order AS (
  SELECT bundle_name, service_name,
         ROUND(AVG(rk), 2) AS avg_position
  FROM (SELECT *, RANK() OVER (PARTITION BY sid ORDER BY first_ts) AS rk FROM per_svc)
  GROUP BY 1, 2
)
SELECT p.bundle_name, p.service_name, o.avg_position,
       COUNT(*) AS sessions_reached,
       ROUND(100 * COUNT(*) / s.n, 1) AS pct_reached,
       ROUND(100 * COUNTIF(p.any_success) / COUNT(*), 1) AS pct_success_when_reached
FROM per_svc p
JOIN sessions s USING (bundle_name)
JOIN step_order o USING (bundle_name, service_name)
GROUP BY p.bundle_name, p.service_name, o.avg_position, s.n
ORDER BY p.bundle_name, o.avg_position
```

Result: Client A, document verification reached by 93.9% of started sessions, liveness 79.3%, face match 47.7%. Client G, OCR 84.1%, liveness 65.1%, face match 42.8%.

### Q3. Attempts per service and retry rate

Scans about 2.1 GB.

```sql
WITH a AS (
  SELECT bundle_session_id sid, service_name, ANY_VALUE(organization_name) org, COUNT(*) n, COUNTIF(status) ok
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'
  GROUP BY 1,2)
SELECT service_name, COUNT(*) svc_sessions, ROUND(AVG(n),2) avg_attempts,
  ROUND(100*COUNTIF(n>1)/COUNT(*),1) pct_retried,
  APPROX_QUANTILES(n,100)[OFFSET(99)] p99_attempts, MAX(n) max_attempts,
  ROUND(100*COUNTIF(ok=0)/COUNT(*),1) pct_never_succeeded,
  APPROX_TOP_COUNT(n, 6) attempt_dist
FROM a GROUP BY 1 HAVING svc_sessions > 1000 ORDER BY svc_sessions DESC
```

Result: liveness retried in 20.7% of service sessions, max 7; document verification 14.2%, max 3; face match 0.2%. OCR figures include side calls (Section 2, row 9a).

### Q4. Last call before a session stopped, by session outcome

Scans about 4.1 GB.

```sql
WITH bs AS (
  SELECT CAST(session_id AS STRING) sid,
    CASE WHEN is_ended='False' THEN 'open' WHEN is_complete='True' AND status='True' THEN 'completed_ok' WHEN is_complete='True' THEN 'complete_status_false' ELSE 'ended_incomplete' END cls
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'),
t AS (
  SELECT bundle_session_id sid, service_name, status, REGEXP_EXTRACT(error_codes, r'^"?\s*(\d{3,5})') code,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time,1,19),'UTC') ts
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-08'),
last_t AS (
  SELECT sid, ARRAY_AGG(STRUCT(service_name, status, code) ORDER BY ts DESC LIMIT 1)[OFFSET(0)] l FROM t GROUP BY sid),
att AS (SELECT sid, service_name, COUNT(*) n FROM t GROUP BY 1,2)
SELECT cls,
  CASE WHEN lt.sid IS NULL THEN 'no_tx' WHEN lt.l.status THEN 'last_tx_success' ELSE CONCAT('last_tx_failed:', IFNULL(lt.l.code,'no_code')) END last_state,
  COUNT(*) sessions,
  APPROX_QUANTILES(a.n, 100)[OFFSET(50)] p50_attempts_last_svc, APPROX_QUANTILES(a.n,100)[OFFSET(90)] p90_attempts_last_svc,
  APPROX_TOP_COUNT(lt.l.service_name, 3) top_last_svc
FROM bs LEFT JOIN last_t lt ON bs.sid=lt.sid LEFT JOIN att a ON a.sid=lt.sid AND a.service_name=lt.l.service_name
GROUP BY 1,2 HAVING sessions >= 300 ORDER BY cls, sessions DESC
```

Result: see Section 4.3.

### Q5. SDK drop-off cause classification

Scans about 6 GB. Counts are per SDK log, not deduplicated.

```sql
WITH l AS (
  SELECT CAST(event_log_id AS STRING) lid, service
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE environment='production' AND SUBSTR(created_at,1,10) BETWEEN '2026-11-02' AND '2026-12-01'),
a AS (
  SELECT sdk_event_log_id lid,
    LOGICAL_OR(key='valify_SuccessExitSDK') ok,
    LOGICAL_OR(key IN ('valify_ExitDialogExit')) user_exit,
    LOGICAL_OR(key IN ('valify_ErrorExitSDK','valify_ForceExitSDK')) err_exit,
    LOGICAL_OR(key IN ('valify_ManualCaptureEnabled','valify_ManualCaptureRetry','valify_ErrorRescan','valify_ActionFailed','valify_SecondChanceFallback','valify_ShowErrorDialog')) quality_sig
  FROM `valify-cloud.valifyanalytics.public_sdkeventaction`
  WHERE environment='production' AND timestamp >= '2026-11-02' AND timestamp < '2026-12-03' GROUP BY 1),
e AS (
  SELECT sdk_event_log_id lid,
    LOGICAL_OR(code IN ('7001','7002','7005','7012','5015','4001','7009','7103','400')) sys_err,
    LOGICAL_OR(code IN ('5002','5001','5039','5010','7004','7003','7006','7008')) block_err,
    LOGICAL_OR(code IN ('4201','4004','4204','4205','7101')) quality_err
  FROM `valify-cloud.valifyanalytics.public_sdkeventerror`
  WHERE environment='production' AND timestamp >= '2026-11-02' AND timestamp < '2026-12-03' GROUP BY 1)
SELECT service,
  CASE WHEN IFNULL(a.ok,false) THEN '0_success'
       WHEN a.lid IS NULL THEN '9_no_actions_logged'
       WHEN IFNULL(e.sys_err,false) THEN '1_system_error_code'
       WHEN IFNULL(e.block_err,false) THEN '2_block_or_limit_code'
       WHEN IFNULL(e.quality_err,false) OR a.quality_sig THEN '3_quality_signal'
       WHEN a.user_exit THEN '4_user_exit_dialog'
       WHEN a.err_exit THEN '5_error_exit_no_reason'
       ELSE '6_no_terminal_event' END cls,
  COUNT(*) logs
FROM l LEFT JOIN a USING(lid) LEFT JOIN e USING(lid)
GROUP BY 1,2 ORDER BY 1,2
```

Result: see Section 4.2. The code lists per class are a proposal and need Product and Engineering sign-off.

---

## 6. Open questions for Product

1. **Which bundles should the funnel cover?** Only bundles where multi-service sessions are common (the 10 bundles with 25% or more multi-service sessions), or all bundles shown one service at a time?
2. **Sessions with no calls** (51.9% of Client A sessions): count them as "Not started" drop-offs, or exclude them? Engineering should first confirm what creates them.
3. **What counts as "completed"?** The platform's `is_complete` flag, or "every expected service succeeded"? They disagree (Risk 1).
4. **Success basis:** API success (cheap, all services) or verdict (liveness pass, document APPROVED; needs a scheduled summary table because `meta_data` scans about 16 GB)?
5. **Abandonment timeout:** accept 10 minutes from the data, pending engineering confirmation of the configured session limit?
6. **Returning users:** is a device-based "came back and succeeded" metric acceptable for SDK clients only, given that it cannot cover API clients?
7. **Fault mapping:** who signs off the class for each error code (KB Open Question #25), including 4001, 5009 and 5019?
8. **Logging requests:** which items in Section 3 should go to Engineering first? Suggested order: session end reason, expected services and flow version, attempt number and limit, SDK exit reason.
9. **The "Lambda Function" bundle** never reaches complete. Exclude it from the Journey page?
