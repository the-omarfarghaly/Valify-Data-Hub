# Journey Data Research, Round 2

> **Checked:** 2026-12-03, `valify-cloud.valifyanalytics`, production only. Every number comes from a query run on that date.
> **Window:** 30 days, 2026-11-02 to 2026-12-01 (UTC), unless a section says otherwise.
> **Working assumption (from Product):** one bundle session = one user journey.
> **Masking:** client names are masked. Same letters as Round 1 (A, B, C, D, E, F, G), plus H to O for smaller bundles. No PII is output: device IDs and national ID numbers were hashed inside the query and only counts are reported.

---

## 1. Summary

1. **Expected flow (M1):** derivable for all 10 multi-service bundles. 11.5% to 86.7% of sessions follow it fully; most of the rest stop early on the same path, which gives a clean "where they fell out" view.
2. **End reason (M2):** verdicts exist for liveness, face match and document verification, but each read of `meta_data` costs 16 to 18 GB. A daily summary table is needed. 121,196 failed liveness calls are empty 0.1 second calls with no verdict and no code.
3. **Linking sessions (M3, M4):** `device_id` is the only usable cross-session key, and only for SDK clients. National ID, IP and client reference are not stored. Time proximity fails (up to 30 candidate sessions within 2 minutes).
4. **Retries (M4):** within a session, OCR side calls can now be separated from true retries using `front_url` / `back_url`. True OCR retry rate is 1.6%, not 40.4%.
5. **No-call sessions (M5) and SDK steps (M6):** for SDK clients, no-call sessions split into blocked, network error, opened and left, or never opened. Client A's 385,393 no-call sessions have no evidence at all. Liveness `ErrorExitSDK` with no reason happens mostly mid-challenge (55%), often about 30 seconds after a challenge prompt.

---

## 2. Modules

### M1. Expected flow per bundle

**Finding.** The expected order = the most common ordered service list among complete-success sessions with 2 or more services.

| Bundle | Expected order | Sessions with calls | Follow it fully | Stopped early on the path | Off the path | Share of successful multi-service sessions on this order |
|---|---|---|---|---|---|---|
| Client A | document_verification > liveness_detection > facial_recognition | 357,266 | 46.5% | 169,113 | 21,868 | 74.6% |
| Client G | ocr_conf > liveness_detection > facial_recognition | 36,488 | 42.7% | 15,085 | 5,806 | 68.7% |
| Client K | ocr > liveness_detection > facial_recognition | 14,109 | 11.5% | 1,599 | 10,889 | 44.3% |
| Client J (shop bundle) | liveness_detection > facial_recognition | 11,172 | 24.9% | 3,245 | 5,149 | 77.1% |
| Client H | ocr > liveness_detection > facial_recognition | 7,975 | 23.7% | 2,879 | 3,206 | 48.0% |
| Client J (API bundle) | liveness_detection > facial_recognition | 6,994 | 36.3% | 1,749 | 2,704 | 100.0% |
| Client O | otp > email_otp | 3,615 | 38.9% | 460 | 1,750 | 61.4% |
| Client L | ocr_conf > facial_recognition > egy_nid_transliteration | 2,122 | 86.7% | 282 | 0 | 99.1% |
| Client M | ocr > facial_recognition > sanction_shield | 1,985 | 56.9% | 686 | 169 | 85.6% |
| Client N | ocr > biometrics | 704 | 57.2% | 200 | 101 | 90.6% |

**Per session (services completed, first not reached, last reached)**, sessions on the expected path (counted from calls only, without the bundle session join, so totals differ slightly from the table above):

| Bundle | Stopped after | First not reached | Sessions | Last step API success |
|---|---|---|---|---|
| Client A | document_verification | liveness_detection | 74,637 | 82.1% |
| Client A | liveness_detection | facial_recognition | 96,215 | 51.1% |
| Client A | full path | none | 167,929 | 98.3% |
| Client G | ocr_conf | liveness_detection | 6,998 | 96.9% |
| Client G | liveness_detection | facial_recognition | 8,232 | 81.6% |
| Client G | full path | none | 15,768 | 99.5% |
| Client H | ocr | liveness_detection | 2,252 | 98.2% |
| Client H | liveness_detection | facial_recognition | 662 | 43.7% |
| Client K | ocr | liveness_detection | 1,206 | 98.7% |
| Client K | liveness_detection | facial_recognition | 412 | 80.1% |
| Client L | ocr_conf | facial_recognition | 265 | 2.3% |
| Client M | ocr | facial_recognition | 606 | 8.1% |

**Coverage.** All sessions with at least one call in these 10 bundles.
**Limitations.**
- "Off the path" is large for Clients K, J and H: these bundles also run other products (for example OTP only, or OCR only), so the expected order is per product, not per bundle. Unconfirmed which off-path sets are separate products.
- Stopping after a successful first step (Client G OCR 96.9%, Client H OCR 98.2%) may be a planned OCR-only use, not a drop-off. Unconfirmed.
- Order comes from first call time. Liveness and face match can overlap in time.

```sql
-- M1a: expected order per bundle and share of sessions that follow it
WITH bs AS (
  SELECT CAST(session_id AS STRING) sid, bundle_name, (is_complete='True' AND status='True') ok
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'
    AND bundle_name IN (<the 10 multi-service bundle names>)),
t AS (
  SELECT bundle_session_id sid, service_name, MIN(time) t0
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-08'
  GROUP BY 1,2),
seq AS (SELECT sid, STRING_AGG(service_name, ' > ' ORDER BY t0) s, COUNT(*) nsvc FROM t GROUP BY 1),
j AS (SELECT bs.*, seq.s, seq.nsvc FROM bs JOIN seq USING(sid)),
multi_ok AS (SELECT bundle_name, s, COUNT(*) c FROM j WHERE ok AND nsvc>=2 GROUP BY 1,2),
top AS (SELECT bundle_name, s expected, c FROM multi_ok QUALIFY ROW_NUMBER() OVER(PARTITION BY bundle_name ORDER BY c DESC)=1)
SELECT j.bundle_name, top.expected,
  COUNT(*) sessions_with_calls,
  COUNTIF(j.s = top.expected) follows_expected,
  ROUND(100*COUNTIF(j.s = top.expected)/COUNT(*),1) pct_follow,
  COUNTIF(j.ok AND j.nsvc>=2) ok_multi,
  ROUND(100*MAX(top.c)/COUNTIF(j.ok AND j.nsvc>=2),1) pct_ok_multi_on_top_order,
  COUNTIF(STARTS_WITH(top.expected, j.s) AND j.s != top.expected) stopped_early_on_path,
  COUNTIF(NOT STARTS_WITH(top.expected, j.s)) off_path
FROM j JOIN top USING(bundle_name)
GROUP BY 1,2 ORDER BY sessions_with_calls DESC
```

---

### M2. End reason from the last transaction

**Finding.** Sessions that did not end complete-success, classified by their last call (30 days):

| End reason (last call) | Sessions marked complete but failed | Sessions ended, not complete |
|---|---|---|
| Success, nothing next | 82,067 | 45,483 (all in the "Lambda Function" bundle) |
| API failure, no code | 72,235 | |
| API failure, code 4201 | 30,526 | |
| Negative verdict: face not similar | 21,477 | |
| API failure, code 5015 | 8,380 | |
| API failure, code 5057 | 4,934 | |
| API failure, code 4205 | 4,140 | |
| API failure, code 4204 | 3,115 | |
| Negative verdict: liveness fail | 1,839 | |
| API failure, codes 4004, 4001, 5019, 5007, 5071, 4301 | 4,402 | |

Groups under 200 sessions are left out. A document DECLINED was never the last call in a group of 200 or more.

**Verdict coverage per service (30 days):**

| Service | Calls | Verdict field | Calls with the field | Negative verdicts |
|---|---|---|---|---|
| liveness_detection | 439,002 | `meta_data.liveness_status` | 303,239 (69.1%) | 96,267 false |
| facial_recognition | 335,221 | `meta_data.is_similar` | 330,094 (98.5%) | 28,574 false |
| document_verification | 397,188 | `ml_errors.core_bridge.outcome` | 396,219 (99.8%) | 62,774 DECLINED |
| root_of_trust_iscore_person_inquiry | 94,656 | `meta_data.is_match` | 91,820 (97.0%) | 2,201 false |
| sanction_shield | 22,619 | `meta_data.is_match` | 22,619 (100%) | 1,354 true (a match) |
| cso_validation, ntra_validation | 148,512 | `meta_data.historical_result` | most rows, boolean or null | meaning Unconfirmed |

**Failed calls with no error code (30 days):**

| Service | Failed, no code | What the row holds |
|---|---|---|
| liveness_detection | 129,775 | 121,196 are API v2, service_version 3: all verdict keys present but null, `ml_errors` = `{}`, average duration 0.1 seconds, 10 clients. 4,292 are v1.1; 4,212 are v2.1 (average 22.8 seconds). No verdict on any of them. |
| cso_validation | 2,726 | `historical_result` null on 1,658, false on 1,068 |
| document_verification | 969 | `core_bridge` present, no outcome |
| ocr | 745 | keys present, no code |
| facial_recognition | 476 | `is_similar` key present, value null |
| biometrics | 317 | mostly null verdict; 15 rows have verdict values |
| ntra_validation | 175 | `historical_result` mostly null |

**Scan cost.** Any query reading `meta_data` scanned 15.8 to 18.4 GB, whatever the date filter (the table is not partitioned). Without `meta_data` the same queries scan 2 to 5 GB.

**Proposed cheap summary table** (needs a scheduled query with write access, which this project does not have today):
- `journey_call_daily`, partitioned by call date, one row per transaction: `transaction_id`, `bundle_session_id`, `organization_name`, `bundle_name`, `service_name`, `status`, `error_code`, `started_at`, `ended_at`, `liveness_status`, `is_similar`, `document_outcome`, `document_failure_code`, `is_match`, `ocr_side`.
- Each daily run still reads `meta_data` once (about 16 to 18 GB per run, so about 0.5 TB a month), but the Journey page then reads a small partitioned table.

**Limitations.** "Success, nothing next" (82,067) is not explained by the fields checked: for the largest group, the identity inquiry, `is_match` is true on almost all calls. Why these sessions are marked failed is Unconfirmed.

```sql
-- M2: end reason from the last transaction, with verdicts (scans about 18 GB)
WITH bs AS (
  SELECT CAST(session_id AS STRING) sid,
    CASE WHEN is_ended='False' THEN 'open' WHEN is_complete='True' AND status='True' THEN 'complete_success'
         WHEN is_complete='True' THEN 'complete_failed' ELSE 'ended_not_complete' END outcome
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'),
t AS (
  SELECT bundle_session_id sid, service_name, status, time,
    REGEXP_EXTRACT(error_codes, r'^"?\s*(\d{3,5})') code,
    LOWER(JSON_VALUE(meta_data,'$.liveness_status')) ls,
    LOWER(JSON_VALUE(meta_data,'$.is_similar')) sim,
    JSON_VALUE(ml_errors,'$.core_bridge.outcome') dv
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-08'),
last_t AS (SELECT sid, ARRAY_AGG(t ORDER BY time DESC LIMIT 1)[OFFSET(0)] l FROM t GROUP BY sid)
SELECT outcome,
  CASE
    WHEN NOT l.status AND l.code IS NOT NULL THEN CONCAT('1 API failure, code ', l.code)
    WHEN NOT l.status THEN '2 API failure, no code'
    WHEN l.ls = 'false' THEN '3 negative verdict: liveness fail'
    WHEN l.service_name IN ('facial_recognition','biometrics') AND l.sim = 'false' THEN '3 negative verdict: face not similar'
    WHEN l.dv = 'DECLINED' THEN '3 negative verdict: document DECLINED'
    WHEN l.dv IN ('FAILED','PENDING') OR (l.service_name='document_verification' AND l.dv IS NULL) THEN '4 document no decision'
    ELSE '5 success, nothing next' END end_reason,
  COUNT(*) sessions
FROM bs JOIN last_t USING(sid)
WHERE outcome != 'complete_success'
GROUP BY 1,2 HAVING sessions >= 200 ORDER BY 1, 3 DESC
```

---

### M3. Linking sessions to the same user

**Finding.**

| Key | Exists? | Link rate | Verdict |
|---|---|---|---|
| `device_id` (SDK) | Yes, 100% of SDK logs | 40.3% to 93.0% of SDK sessions share a device with another session of the same client (table below) | **Usable for SDK clients.** Not usable for API clients. |
| Request IP | No | 0 | No IP column in any table; no IP key in `meta_data` (0 of all calls, 30 days). |
| Client reference in request or `meta_data` | No | 0 | No user or customer reference key (0 of all calls, 30 days). |
| OCR-extracted national ID (hashed) | Practically no | 461 of 2.5M calls hold a 14-digit pattern starting with 2 or 3 (ocr 190, identity inquiry 191 in `ml_errors`, face match 69, ocr_conf 10, passport 1); at most 1 value seen in 2 sessions | **Not usable.** OCR results are not stored in BigQuery. Some matches may not even be ID numbers. |
| Time proximity, same client | Derivable | Sessions with exactly 1 other session starting within 120 s: Client B 0.3%, Client C 0.5%, Client E 4.0%, Client D 6.1%, Client F 14.9% (7 days) | **Not usable.** Median candidates within 120 s: Client B 30, Client C 13, Client E 9. |

`device_id` link rate per SDK client (30 days, hashed):

| SDK client | SDK sessions | Sessions on a device used more than once | On a device with over 20 sessions | On a device also seen at another client |
|---|---|---|---|---|
| Client B (account 1) | 57,406 | 56.9% | 0.0% | 1.83% |
| Client F (account 1) | 44,346 | 68.2% | 2.9% | 1.52% |
| Client B (account 2) | 20,370 | 50.8% | 0.0% | 4.68% |
| Client E | 17,904 | 40.3% | 0.3% | 0.21% |
| Client G | 17,642 | 80.5% | 1.5% | 0.30% |
| Client H | 5,383 | 75.7% | 2.4% | 0.04% |
| Client I | 4,580 | 93.0% | 3.9% | 0.04% |
| Client J (account 1) | 4,328 | 87.2% | 3.9% | 3.60% |
| Client J (account 2) | 4,255 | 86.0% | 5.3% | 2.51% |
| Client F (account 2) | 1,432 | 63.8% | 1.5% | 14.32% |

**Limitations.** A device is not a person. Devices with more than 20 sessions (up to 66 for one device in 30 days) are probably shared or agent devices and should be excluded. A device can only link sessions that have SDK logs, so for single-service clients it cannot link an OCR session to a later non-SDK service session (for example transliteration or OTP).

```sql
-- M3b: device_id link rate per client (device IDs hashed, never output)
WITH l AS (
  SELECT DISTINCT TO_HEX(SHA256(device_id)) dev, bundle_session_id
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE environment='production' AND SUBSTR(created_at,1,10) BETWEEN '2026-11-02' AND '2026-12-01'),
b AS (SELECT bundle_session_id, organization_name org FROM `valify-cloud.valifyanalytics.public_bundlesession`
      WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-10-30' AND '2026-12-02'),
j AS (SELECT l.*, b.org FROM l JOIN b USING(bundle_session_id)),
d AS (SELECT org, dev, COUNT(DISTINCT bundle_session_id) n FROM j GROUP BY 1,2),
cross_org AS (SELECT dev, COUNT(DISTINCT org) orgs FROM j GROUP BY 1)
SELECT d.org_rank, SUM(n) sessions, COUNT(*) devices,
  ROUND(100*SUM(IF(n>1,n,0))/SUM(n),1) pct_sessions_on_shared_device,
  ROUND(100*SUM(IF(n>20,n,0))/SUM(n),1) pct_sessions_on_device_over_20,
  MAX(n) max_sessions_one_device,
  ROUND(100*SUM(IF(c.orgs>1,n,0))/SUM(n),2) pct_on_device_seen_at_2plus_clients
FROM (SELECT *, DENSE_RANK() OVER(ORDER BY tot DESC) org_rank FROM (SELECT *, SUM(n) OVER(PARTITION BY org) tot FROM d)) d
JOIN cross_org c USING(dev)
GROUP BY 1 ORDER BY 1 LIMIT 10
```

---

### M4. Retry indicators

**Finding, within a session (API, all clients).** OCR calls carry the side in `meta_data`: `front_url` set only = front call, `back_url` set only = back call, both set = one call with both sides. A true retry = 2 or more calls of the same side.

| Service | Service sessions | More than one call (naive) | True retry, same side | Front then back, once each | One call with both sides |
|---|---|---|---|---|---|
| ocr | 495,851 | 40.4% | **1.6%** | 192,276 | 246,013 |
| ocr_conf | 35,213 | 79.9% | **7.7%** | 25,397 | 4,193 |

For other services the side does not apply; retries = calls per service per session (Round 1: liveness 20.7%, document verification 14.2%, face match 0.2%).

**Finding, across sessions (SDK clients only, `device_id`, same client, sessions started 2026-11-02 to 2026-11-24, followed for 7 days):**

| This session | Sessions | New session on same device within 7 days | Next session complete-success | Median time to next | p90 time to next |
|---|---|---|---|---|---|
| Not complete-success | 43,762 | 65.3% | 35.4% | 130 s | 30,603 s (8.5 h) |
| Complete-success | 94,001 | 30.9% | 22.9% | 137 s | 4,278 s |

**Limitation.** 30.9% of successful sessions are also followed by a new session on the same device. For single-service clients that next session is often the next service, not a retry. A clean cross-session retry rate needs "next session has the same service as the failed one"; that step was not tested in this round.

| Indicator | API clients | SDK clients |
|---|---|---|
| Same-service retry within a session | Yes | Yes |
| OCR side vs retry (`front_url`, `back_url`) | Yes (needs `meta_data`, so the summary table) | Yes |
| Retry in a new session | **No** (no link key) | Yes, via `device_id` |
| Capture retries before any call (manual capture, rescan) | No | Yes |

```sql
-- M4a: OCR side vs true retry within a session (scans about 16 GB)
WITH c AS (
  SELECT bundle_session_id sid, service_name,
    CASE WHEN IFNULL(JSON_VALUE(meta_data,'$.front_url'),'')!='' AND IFNULL(JSON_VALUE(meta_data,'$.back_url'),'')!='' THEN 'both'
         WHEN IFNULL(JSON_VALUE(meta_data,'$.front_url'),'')!='' THEN 'front'
         WHEN IFNULL(JSON_VALUE(meta_data,'$.back_url'),'')!='' THEN 'back'
         ELSE 'none' END side
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'
    AND service_name IN ('ocr','ocr_conf')),
s AS (
  SELECT sid, service_name, COUNT(*) calls,
    COUNTIF(side='front') f, COUNTIF(side='back') b, COUNTIF(side='both') fb, COUNTIF(side='none') nn
  FROM c GROUP BY 1,2)
SELECT service_name, COUNT(*) service_sessions,
  ROUND(100*COUNTIF(calls>1)/COUNT(*),1) pct_more_than_one_call,
  ROUND(100*COUNTIF(f>1 OR b>1 OR fb>1 OR nn>1)/COUNT(*),1) pct_true_retry_same_side,
  COUNTIF(f=1 AND b=1 AND fb=0) front_then_back_once,
  COUNTIF(fb>=1 AND f=0 AND b=0) single_call_both_sides,
  COUNTIF(f>=1 AND b=0 AND fb=0) front_only,
  COUNTIF(b>=1 AND f=0 AND fb=0) back_only,
  COUNTIF(nn>0) has_call_without_image
FROM s GROUP BY 1
```

---

### M5. Sessions with no calls

**Finding.** 487,658 no-call sessions in 30 days (groups of 100 or more), classified by SDK evidence:

| Class | Sessions | Main bundles |
|---|---|---|
| 1. Blocked before the first call (SDK codes 5001, 5002, 5039, 5010, 7004, 7003, 7006, 7008) | 4,604 | Client F 3,854 |
| 2. System or network error before the first call (7001, 7002, 7005 and similar) | 3,824 | Client B 1,812 |
| 3. Opened and left (exit dialog) | 17,045 | Client F 8,638, Client B 5,192 |
| 4. Opened, no call, no reason logged | 14,594 | Client F 5,282, Client B 4,936, Client G 3,366 |
| 5. SDK client, no SDK log for this session (never opened, or used outside the SDK) | 60,276 | Client F 25,053, Client B 12,787, Client G 8,595 |
| 6. API-only client, no evidence | 387,315 | **Client A 385,393** |

- `public_bundlesession.last_updated` equals `time` for these sessions (median gap 0 seconds), so the platform records nothing after creation.
- **Client A:** no SDK logs exist. A timing test (2026-11-24 to 2026-11-30) found no pairing with Client A's real sessions: a real session starts within 2 seconds after 28.5% of no-call sessions and after 26.2% of real sessions. The hourly pattern is the same (average UTC hour 14.4 vs 14.5). They look like ordinary traffic. The cause (integration artifact or users who never started) is Unconfirmed and needs Client A or Engineering.
- **Gate rejections server-side:** none are logged (Round 1: 5002 and 8009 never appear in `public_transaction`).

**Limitation.** "SDK client" means the client had any SDK log in the window. Class 5 can include sessions a client runs through the API on purpose.

```sql
-- M5: sessions with no calls, classified by SDK evidence (scans about 11 GB)
WITH bs AS (
  SELECT CAST(session_id AS STRING) sid, bundle_session_id, organization_name org, bundle_name,
    TIMESTAMP_DIFF(SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(last_updated,1,19),'UTC'), SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time,1,19),'UTC'), SECOND) lu_gap
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'),
tx AS (SELECT DISTINCT bundle_session_id sid FROM `valify-cloud.valifyanalytics.public_transaction`
       WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-08'),
lg AS (SELECT bundle_session_id, ARRAY_AGG(CAST(event_log_id AS STRING)) lids FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
       WHERE environment='production' AND SUBSTR(created_at,1,10) BETWEEN '2026-11-01' AND '2026-12-02' GROUP BY 1),
er AS (SELECT sdk_event_log_id lid, LOGICAL_OR(code IN ('5001','5002','5039','5010','7004','7003','7006','7008')) gate,
              LOGICAL_OR(code IN ('7001','7002','7005','7012','7009','7103','400','5015','4001')) sys
       FROM `valify-cloud.valifyanalytics.public_sdkeventerror`
       WHERE environment='production' AND timestamp >= '2026-11-01' AND timestamp < '2026-12-03' GROUP BY 1),
ac AS (SELECT sdk_event_log_id lid, COUNT(*) n_actions,
              LOGICAL_OR(key IN ('valify_ExitDialogExit')) user_exit,
              LOGICAL_OR(key IN ('valify_StartCaptureFrontID','valify_StartLiveness','valify_CaptureFrontID')) reached_capture
       FROM `valify-cloud.valifyanalytics.public_sdkeventaction`
       WHERE environment='production' AND timestamp >= '2026-11-01' AND timestamp < '2026-12-03' GROUP BY 1),
sdk AS (
  SELECT lg.bundle_session_id, LOGICAL_OR(IFNULL(er.gate,false)) gate, LOGICAL_OR(IFNULL(er.sys,false)) sys,
         SUM(IFNULL(ac.n_actions,0)) n_actions, LOGICAL_OR(IFNULL(ac.user_exit,false)) user_exit, LOGICAL_OR(IFNULL(ac.reached_capture,false)) reached_capture
  FROM lg, UNNEST(lids) lid LEFT JOIN er ON er.lid=lid LEFT JOIN ac ON ac.lid=lid GROUP BY 1),
sdk_orgs AS (SELECT DISTINCT b.organization_name org FROM lg JOIN `valify-cloud.valifyanalytics.public_bundlesession` b USING(bundle_session_id) WHERE b.environment='production')
SELECT bs.bundle_name,
  CASE
    WHEN sdk.bundle_session_id IS NOT NULL AND sdk.gate THEN '1 blocked before first call (SDK gate error)'
    WHEN sdk.bundle_session_id IS NOT NULL AND sdk.sys THEN '2 system or network error before first call'
    WHEN sdk.bundle_session_id IS NOT NULL AND sdk.user_exit THEN '3 opened and left (exit dialog)'
    WHEN sdk.bundle_session_id IS NOT NULL AND sdk.n_actions > 0 THEN '4 opened, no call, no reason'
    WHEN sdk.bundle_session_id IS NOT NULL THEN '5 SDK log, no events'
    WHEN so.org IS NOT NULL THEN '6 SDK client, no SDK log (never opened, or opened outside SDK)'
    ELSE '7 API-only client, no evidence (integration artifact or never used)' END cls,
  COUNT(*) sessions,
  APPROX_QUANTILES(lu_gap,100)[OFFSET(50)] p50_lastupdated_minus_created_s
FROM bs LEFT JOIN tx USING(sid) LEFT JOIN sdk USING(bundle_session_id) LEFT JOIN sdk_orgs so USING(org)
WHERE tx.sid IS NULL
GROUP BY 1,2 HAVING sessions >= 100 ORDER BY 1, 3 DESC
```

(Class numbers in the query run 1 to 7; class 5 had no group of 100 or more, so the table above renumbers 6 and 7 as 5 and 6.)

---

### M6. SDK step-level data (liveness and egy_nid_ocr)

**Event catalog (30 days, events seen in 50 or more logs).** Android sends most user steps as `action`; iOS sends the same steps as `response`. A funnel must map both.

| SDK | Event (type:key) | Logs | Platforms | SDK versions sending it |
|---|---|---|---|---|
| egy_nid_ocr | response:CreateSession | 171,768 | Android, iOS | 12 (2.4.2 to 3.6.1) |
| egy_nid_ocr | response:OpenTutorial / action:FinishTutorial | 163,833 / 145,170 | both | 12 |
| egy_nid_ocr | action:StartCaptureFrontID / CaptureFrontID | 122,320 / 74,790 | Android | 8 |
| egy_nid_ocr | response:StartCaptureFrontID | 21,496 | iOS | 5 |
| egy_nid_ocr | response:Uploading / CaptureLoading | 129,900 / 97,458 | both | 12 / 11 |
| egy_nid_ocr | response:DisplayFlipID / action:DismissFlipID | 122,739 / 102,826 | both / Android | 12 / 8 |
| egy_nid_ocr | action:StartCaptureBackID / CaptureBackID | 102,826 / 62,542 | Android | 8 |
| egy_nid_ocr | response:GetData / ReviewData | 116,378 / 74,983 | both | 12 / 9 |
| egy_nid_ocr | action:InformationAccepted | 73,365 | both | 9 |
| egy_nid_ocr | ManualCaptureEnabled, ManualCaptureTaken, ManualCaptureAccepted, ManualCaptureRetry, ManualCaptureFormat_256 | 6,692 to 47,360 | both | 3 to 9 |
| egy_nid_ocr | action:ShowExitDialog / ExitDialogExit / DismissExitDialog | 22,768 / 15,902 (+4,280 iOS) / 669 | both | 5 to 12 |
| egy_nid_ocr | SuccessExitSDK | 95,009 Android, 18,577 iOS | both | 8 / 5 |
| egy_nid_ocr | ErrorExitSDK | 14,093 Android, 1,037 iOS | both | 8 / 5 |
| egy_nid_ocr | ShowErrorDialog, ErrorRescan | 10,175 / 3,040 | both | 12 |
| egy_nid_ocr | errors 7101, 7002, 7006, 4201, 7001, 5002, 7103, 7004, 7005 | 7,408, 6,301, 4,373, 2,401, 1,189, 630, 527, 449, 322 | both | 2 to 11 |
| liveness | response:CreateSession / DisplayInstructions / action:StartLiveness | 12,351 / 16,957 / 15,919 | both | 11 (3.1.0 to 4.3.1) |
| liveness | Challenge requests: LookStraightStart, LookStraight, LookLeft, LookRight, CloseEyes, Smile | 2,783 to 16,028 | both (Smile split by platform) | 3 to 11 |
| liveness | Challenge actions: LookStraightStart, LookStraight, LookLeft, LookRight, CloseEyes, Smile | 2,130 to 12,011 | both | 3 to 10 |
| liveness | iOS 4.x only: FrameArrivedFromCamera, FrameArrivedToVision, setNewTask, ActionSuccess, ActionFailed, FallbackInstruction, DetectionStarted | 1,165 to 3,869 | iOS | 3 (4.0.3 to 4.1.9) |
| liveness | response:SecondChanceFallback | 865 | Android | 1 (4.2.13) |
| liveness | response:LivenessEnd / FaceMatchEvent | 10,723 / 10,707 | both | 11 |
| liveness | SuccessExitSDK | 6,465 Android, 2,441 iOS | both | 6 / 5 |
| liveness | ErrorExitSDK | 4,710 Android, 3,054 iOS | both | 6 / 5 |
| liveness | ForceExitSDK | 3,069 | both | 11 |
| liveness | ShowExitDialog / ExitDialogExit / Stay | 558 / 331 / 233 | Android | 5 to 6 |

**Screen funnel (30 days, per SDK log).** Exit events are excluded when picking the last screen, because exits are logged after the user has left.

| SDK, platform | Screen | Reached | Median seconds on screen | Last screen of non-success logs |
|---|---|---|---|---|
| egy_nid_ocr, Android (146,248 logs, 51,239 non-success) | Initialization | 99.9% | 2 | 8,365 |
| | Tutorial | 95.0% | 6 | 8,205 |
| | Camera Front Side | 89.3% | 22 | **23,660** |
| | FlipID | 70.7% | 4 | 1,738 |
| | Camera Back Side | 72.4% | 21 | 7,907 |
| | Review Data | 40.3% | 6 | 1,354 |
| egy_nid_ocr, iOS (25,616 logs, 7,039 non-success) | Initialization | 100% | 1 | 1,045 |
| | Tutorial | 97.2% | 5 | 2,501 |
| | Camera Front Side | 86.6% | 14 | **2,749** |
| | FlipID | 75.4% | 3 | 86 |
| | Camera Back Side | 75.1% | 12 | 307 |
| | Loading | 73.9% | 0 | 171 |
| | Review Data | 63.1% | 1 | 180 |
| liveness, Android (13,574 logs, 7,109 non-success) | Host | 48.8% | 2 | 2,522 |
| | Tutorial | 82.7% | 7 | 223 |
| | Detection | 80.3% | 15 | **3,249** |
| | Uploading | 55.0% | 0 | 861 |
| liveness, iOS (5,776 logs, 3,335 non-success) | Initialization | 99.1% | 0 | 1,121 |
| | Camera | 99.4% | 0 | **1,355** |
| | Loading | 56.5% | 0 | 822 |

Review Data is reached by only 40.3% on Android because some clients end on the back-side camera without a review step (SuccessExitSDK is logged on Camera Back Side for 105,357 events in Round 1).

**The liveness `ErrorExitSDK` with no reason (6,692 logs ending in it, 30 days).** The last event before the exit:

| Last event before ErrorExitSDK | Logs | Share | Median seconds from that event to exit |
|---|---|---|---|
| During a challenge (a Look, Smile or CloseEyes request or action, or iOS ActionFailed) | 3,711 | 55% | 30 s after LookStraightStartRequest on Android (1,760 logs); 3 to 17 s after other prompts |
| Camera started, frames arriving (iOS FrameArrivedFromCamera, DetectionStarted) | 1,155 | 17% | 1 to 4 s |
| Before liveness started (CreateSession, DisplayInstructions) | 954 | 14% | 1 to 3 s |
| After the result came back (FaceMatchEvent, LivenessEnd) | 872 | 13% | 14 to 23 s |

- Only 3 of the 6,692 logs have any SDK error row.
- Almost all of these sessions (all but 28) still have a server liveness call, so the user, or another SDK run in the same session, reached the server.
- The 30-second gap after the first challenge prompt on Android suggests a challenge timeout. **Unconfirmed**; the SDK team should confirm.

**Limitations.** SDK timestamps are whole seconds. Counts are per log, not deduplicated (7.6% of liveness logs are duplicates, KB). Covers SDK clients only.

```sql
-- M6c: liveness logs ending in ErrorExitSDK with no SDK error code: the last event before it
WITH l AS (SELECT CAST(event_log_id AS STRING) lid, device_type, bundle_session_id
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE environment='production' AND SUBSTR(created_at,1,10) BETWEEN '2026-11-02' AND '2026-12-01' AND service='liveness'),
e AS (SELECT sdk_event_log_id lid, key, screen, timestamp ts, event_action_id
  FROM `valify-cloud.valifyanalytics.public_sdkeventaction`
  WHERE environment='production' AND timestamp >= '2026-11-02' AND timestamp < '2026-12-03'),
err AS (SELECT DISTINCT sdk_event_log_id lid FROM `valify-cloud.valifyanalytics.public_sdkeventerror`
  WHERE environment='production' AND timestamp >= '2026-11-02' AND timestamp < '2026-12-03'),
j AS (SELECT l.device_type, l.bundle_session_id, e.* FROM e JOIN l USING(lid)),
target AS (
  SELECT lid FROM j GROUP BY lid
  HAVING LOGICAL_OR(key='valify_ErrorExitSDK') AND NOT LOGICAL_OR(key='valify_SuccessExitSDK')),
first_exit AS (SELECT lid, MIN(ts) exit_ts FROM j WHERE key='valify_ErrorExitSDK' GROUP BY 1),
before AS (
  SELECT j.device_type, j.lid, j.bundle_session_id, fe.exit_ts,
    ARRAY_AGG(STRUCT(j.key, j.screen, j.ts) ORDER BY j.ts DESC, j.event_action_id DESC LIMIT 1)[SAFE_OFFSET(0)] last_ev
  FROM j JOIN target USING(lid) JOIN first_exit fe USING(lid)
  WHERE j.ts <= fe.exit_ts AND j.key NOT IN ('valify_ErrorExitSDK','valify_ForceExitSDK')
  GROUP BY 1,2,3,4),
tx AS (SELECT b.bundle_session_id, LOGICAL_OR(t.status) any_ok, COUNT(*) n
  FROM `valify-cloud.valifyanalytics.public_transaction` t
  JOIN `valify-cloud.valifyanalytics.public_bundlesession` b ON CAST(b.session_id AS STRING)=t.bundle_session_id
  WHERE t.environment='production' AND t.service_name='liveness_detection' AND SUBSTR(t.time,1,10) BETWEEN '2026-11-02' AND '2026-12-02'
    AND b.environment='production' AND SUBSTR(b.time,1,10) BETWEEN '2026-11-01' AND '2026-12-02'
  GROUP BY 1)
SELECT bf.device_type, IFNULL(bf.last_ev.key,'(no event before exit)') last_event_before_exit, bf.last_ev.screen,
  COUNT(*) logs, COUNTIF(err.lid IS NOT NULL) with_sdk_error,
  APPROX_QUANTILES(TIMESTAMP_DIFF(bf.exit_ts, bf.last_ev.ts, SECOND),100)[OFFSET(50)] p50_secs_to_exit,
  COUNTIF(tx.bundle_session_id IS NULL) no_server_liveness_call,
  COUNTIF(tx.any_ok) server_liveness_api_success
FROM before bf LEFT JOIN err USING(lid) LEFT JOIN tx USING(bundle_session_id)
GROUP BY 1,2,3 HAVING logs >= 50 ORDER BY logs DESC
```

---

## 3. Two views (M7)

### View 1: All clients (server data)

| Metric | Definition | Source | Coverage |
|---|---|---|---|
| Sessions started | Bundle sessions with at least one call | `public_bundlesession` + `public_transaction` | All clients |
| Sessions with no call | Sessions with no call after 10 minutes. Shown apart, not as drop-off | same | All clients; cause unknown for API clients |
| Step reach | Share of started sessions that called each step of the expected order (M1) | `public_transaction` | 10 multi-service bundles only |
| Drop-off point | Last step reached and first step not reached (M1) | same | 10 multi-service bundles |
| Step success | API success per step; verdict per step for liveness, face match, document, identity inquiry | `status`; summary table for verdicts (M2) | Verdict needs the summary table |
| End reason | Last call: API failure with code, API failure without code, negative verdict, success then nothing (M2) | `public_transaction` + summary table | All clients; "no code" is 31% of failed-session endings |
| Retry within session | 2 or more calls of the same service (OCR: same side) in a session | `public_transaction` + `ocr_side` | All clients |
| Attempts before success or exit | Calls per step until first success or session end | `public_transaction` | All clients |
| Time per step, time between steps | First call to last call end; gap to next step | `time`, `last_updated` | All clients; `last_updated` as end is Unconfirmed |
| Abandoned | Not complete-success and no call for 10 minutes | derived | All clients |

### View 2: SDK clients (server data plus SDK events)

Everything in View 1, plus:

| Metric | Definition | Source | Coverage |
|---|---|---|---|
| Screen funnel | Share of SDK runs reaching each screen (M6) | `public_sdkeventaction` | 9.2% of sessions, 18 of 46 clients |
| Time on screen | First event on the screen to first event on the next screen | same | same; whole seconds |
| Last screen before exit | Last non-exit event's screen | same | same |
| Exit type | Success, user exit (exit dialog), error exit, forced exit, no terminal event | same | same; error exit has no reason |
| Capture struggle | Manual capture offered or retried, rescan, challenge failed, second-chance fallback | same | same; events differ by platform and version |
| Blocked or failed before first call | SDK errors 5001, 5002, 5039, 7001, 7006 and others before any server call (M5) | `public_sdkeventerror` | same |
| Came back in a new session | Same `device_id`, same client, new session within 7 days, and whether it succeeded (M4) | `public_sdkeventlog` | same; exclude devices with over 20 sessions |
| Device, OS, SDK version | Breakdown of all of the above | `public_sdkeventlog` | 100% of SDK logs |

---

## 4. Open questions for Product

1. **Off-path sessions:** for Clients K, J and H, should the funnel be built per product (for example "OCR only" as its own flow), or only from the full expected order?
2. **First-step-only sessions:** are Client G's 6,998 and Client H's 2,252 OCR-only sessions planned OCR-only use, or drop-offs?
3. **Summary table:** approve a daily scheduled table (about 16 to 18 GB per run, about 0.5 TB a month) so the page can show verdicts and OCR sides? It needs a service account with write access to a dataset.
4. **Empty liveness calls:** 121,196 API v2 liveness calls in 30 days fail in 0.1 seconds with no verdict and no code. Hide them from the funnel, or show them as "System"? Engineering should explain what they are.
5. **Client A no-call sessions (385,393):** ask Client A or Engineering what creates them before showing them anywhere.
6. **Cross-session retry:** accept a device-based "came back" metric for SDK clients only, with devices over 20 sessions excluded?
7. **Liveness challenge timeout:** ask the SDK team whether a 30-second challenge timeout triggers `ErrorExitSDK`, and to log an exit reason.
8. **"Success, nothing next" in failed sessions (82,067):** Engineering should explain why these sessions are marked failed when the last call succeeded.
