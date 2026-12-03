# Journey Data Spec

> **Single source of journey data** for the Journey page ("where do users fall out, and why").
> **Checked:** 2026-12-03, `valify-cloud.valifyanalytics`, production only. Every number comes from a query run on that date.
> **Window:** 30 days, 2026-11-02 to 2026-12-01 (UTC), unless a row says otherwise.
> **Builds on:** `docs/Journey_Data_Availability.md` (Round 1) and `docs/Journey_Data_Research_Round2.md` (Round 2). Where this file and those disagree, this file is newer.
> **Masking:** client names are masked (Client A to O, same letters as Rounds 1 and 2). Bundles not in the mask list are called "Unlisted bundle 1, 2, ...". No PII is output: device IDs are hashed inside the query and only counts are reported.

---

## 1. Scope

This file defines what the Journey page can measure from BigQuery today, and how. It covers the journey unit, the definitions, every data point with its source and coverage, the expected service order per bundle and product, the results of tasks T1 to T4, a tested query for each data point, and the logging Engineering must add. It reports data only. It does not cover page design, layout or presentation.

---

## 2. Final decisions (Product, applied as data rules)

| # | Decision | Data rule |
|---|---|---|
| D1 | Bundles running several products (Clients K, J, H) get a separate expected service order per product | Section 5.2 lists the products per bundle |
| D2 | Sessions that stop after OCR (Clients G, H) are planned OCR-only use, pending T1 | **T1 does not support D2** for SDK-linked sessions. See Section 6.1 |
| D3 | Summary table refreshes weekly, not daily | Section 6.4 |
| D4 | Empty liveness calls (API v2, 0.1 s, no verdict, no code) are classed "Unexplained". Not a system issue | End reason class 3 (Section 3.7). Samples in Section 6.2 |
| D5 | Sessions with no calls are "Initiated, not started", marked "Cause not confirmed" | Section 3.3 |
| D6 | Returning users: SDK clients only, by `device_id`. Keep all devices. Report the share of sessions on devices with over 20 sessions as context | Section 3.6 |
| D7 | Liveness `ErrorExitSDK` with no reason: report last event and time to exit as is. The 30-second pattern is "Not understood" | Data point S9 (Section 4.2) |
| D8 | Sessions marked failed with a successful last call (82,067) are possibly "API success, negative decision" | **T3 found a negative decision in only 1,523.** See Section 6.3 |

---

## 3. Definitions

### 3.1 Journey unit
One **bundle session** = one journey: `public_bundlesession`, one row per `session_id`. Deduplicate: 255 duplicate rows exist in 90 days. Calls join with `CAST(bs.session_id AS STRING) = t.bundle_session_id` (99.2% of calls match). SDK logs join with `sdkeventlog.bundle_session_id = bs.bundle_session_id`.

A journey can span two sessions (see T1, Client H). Only SDK sessions can be linked across sessions.

### 3.2 Started
A session with **at least one call** in `public_transaction`. 1,529,219 sessions in 30 days.

### 3.3 Initiated, not started
A session with **no call** in `public_transaction`. Label: **"Cause not confirmed"** (D5). 485,187 in 30 days; 385,393 of them belong to Client A, which has no SDK logs. For SDK clients, SDK logs give a sub-class (data point S6).

### 3.4 Abandoned
A started session that is **not complete-success** and has **no call for 10 minutes**. Basis: only 30 of 1,529,219 started sessions had a call more than 10 minutes after creation (p99.9 = 580 s). Session status fields have no "abandoned" or "expired" value.

### 3.5 Retry
Two or more calls of the **same service in the same session**. For `ocr` and `ocr_conf`, only calls of the **same side** count (`front_url` set only = front, `back_url` set only = back, both = both sides in one call). True OCR retry rate: 1.6% (naive count: 40.4%). `ocr_conf`: 7.7% (naive: 79.9%).

### 3.6 Returning user (D6)
SDK clients only. Same hashed `device_id`, same organization, a **new session within 7 days**. All devices are kept. Context to report beside it: share of sessions on devices with over 20 sessions in 30 days: 1.8% of not complete-success sessions, 1.1% of complete-success sessions; per SDK client 0.0% to 5.3% (max 66 sessions on one device).

| This session | Sessions (started 2026-11-02 to 2026-11-24) | New session on same device within 7 days | That next session complete-success | Median time to next |
|---|---|---|---|---|
| Not complete-success | 43,757 | 28,564 (65.3%) | 15,518 | 130 s |
| Complete-success | 94,001 | 29,023 (30.9%) | 21,504 | 137 s |

### 3.7 End reason classes
Taken from the **last call** of a session that did not end complete-success. Applied in this order:

| # | Class | Rule |
|---|---|---|
| 1 | API failure, with code | `status = false` and a code in `error_codes` |
| 2 | API failure, no code | `status = false`, no code, and not class 3 |
| 3 | Unexplained (D4) | `liveness_detection`, `api_version = 'v2'`, `service_version = '3'`, `status = false`, `error_codes = '{}'`, `ml_errors = '{}'` |
| 4 | Negative decision | `liveness_status` false; `is_similar` false (face, biometrics); document `DECLINED`; identity inquiry `is_match` false; sanction `is_match` true; `ocr_conf` front or back validity false or `expired` true |
| 5 | Document, no decision | document `FAILED`, `PENDING` or no outcome |
| 6 | API success, next expected step not called | No negative decision, and the next step of the expected order (Section 5) or the OCR back side was never called |
| 7 | API success, session marked failed, not explained (D8) | Everything else. Sub-class 7a: Client D identity inquiry with `historical_result = true` (Section 6.3) |

Sessions with no call are not given an end reason (Section 3.3). Sessions "ended, not complete" in the bundle "Lambda Function" (45,483 in 30 days, all with a successful last call) are a separate known case: that bundle never completes.

### 3.8 Success basis
- **API success:** `public_transaction.status = true`. The call worked technically.
- **Decision success:** the verdict field says pass (Section 4.1, data point A13). API success includes negative decisions: for example document `DECLINED` and liveness fail.
- **Session success:** `is_complete = 'True' AND status = 'True'`. It does not follow from the last call alone, and "complete" does not mean every expected step ran.

---

## 4. Data points

Status key: **Available** = a field holds it. **Derivable** = computed from fields that exist. SQL references point to Section 7.

### 4.1 Available for all clients (server data)

| # | Data point | Definition | Source (table.field) | How calculated | Coverage | Limitation | SQL |
|---|---|---|---|---|---|---|---|
| A1 | Journey ID | One bundle session | `public_bundlesession.session_id`, `bundle_session_id` | Deduplicate on `session_id` | 100% | 255 duplicate rows in 90 days | Q1 |
| A2 | Client, bundle | Who ran the journey | `public_bundlesession.organization_name`, `bundle_name` | As stored | 100% | Mask on output. Some clients have two organizations | Q1 |
| A3 | Session start | Creation time | `public_bundlesession.time` | `SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time,1,19), 'UTC')` | 100% | UTC string | Q8 |
| A4 | Session end | Last call end | `public_transaction.last_updated` | `MAX(last_updated)` per session | Started sessions | `public_bundlesession.last_updated` is not the end. No end for no-call sessions. `last_updated` as response time is Unconfirmed (KB OQ #23) | Q8 |
| A5 | Final status | Platform status | `public_bundlesession.is_ended`, `is_complete`, `status` | open / complete-success / complete-failed / ended-not-complete | 100% | No "abandoned" value. 1,424 open in 90 days | Q1 |
| A6 | Started vs initiated, not started | Any call or none | `public_transaction.bundle_session_id` | Left join sessions to calls | 100% | Cause of no-call sessions not confirmed (D5) | Q1 |
| A7 | Ordered services reached | Services in call order | `public_transaction.service_name`, `time` | `STRING_AGG(service_name ORDER BY MIN(time))` per session | Started sessions | Services can overlap in time | Q2 |
| A8 | Product and expected order | Which expected order the session belongs to | Section 5 | Match A7 to the product list | 10 multi-service bundles, plus D1 products | Expected order is inferred from data, not logged | Q2, Q14 |
| A9 | Last step reached, first step not reached | Drop-off point on the expected order | A7 + A8 | Compare A7 with the expected order | Same as A8 | Only for sessions on the path | Q2 |
| A10 | Attempts and retries per step | Calls per service per session | `public_transaction`, `meta_data.front_url`, `back_url` | `COUNT(*)` per service; OCR by side (Section 3.5) | 100% of calls | OCR side needs `meta_data` (summary table) | Q6, Q7 |
| A11 | API result per call | Call worked or not | `public_transaction.status` (BOOL) | As stored | 100% | Not the decision | Q7 |
| A12 | Error code per call | First code in `error_codes` | `public_transaction.error_codes` | `REGEXP_EXTRACT(error_codes, r'^"?\s*(\d{3,5})')` | 53.1% of failed calls have a code (90 days) | 46.9% of failed calls have none | Q3 |
| A13 | Decision per call | Verdict of the call | liveness `meta_data.liveness_status`; face and biometrics `meta_data.is_similar`; document `ml_errors.core_bridge.outcome`; identity inquiry and sanction `meta_data.is_match`; `ocr_conf` `meta_data.front_data_validity`, `back_data_validity`, `expired`; otp `meta_data.attempts[].verified` | `JSON_VALUE` on each field | liveness 69.1%, face 98.5%, document 99.8%, identity inquiry 97.0%, sanction 100% of calls | Each read of `meta_data` scans 16 to 19 GB. `historical_result` (cso, ntra, identity inquiry) meaning Unconfirmed | Q3, Q4 |
| A14 | End reason | Class of the last call | A11 to A13 | Section 3.7 | Started sessions not complete-success | Class 7 is not explained by any field | Q3, Q4 |
| A15 | Empty liveness flag (D4) | Liveness call with no verdict | `api_version`, `service_version`, `status`, `error_codes`, `ml_errors` | Rule in Section 3.7, class 3 | 121,196 calls in 30 days | Cause Unexplained | Q5 |
| A16 | Time per step, gap between steps, retry gap | Durations | `time`, `last_updated` | Step: first call start to last call end. Gap: `LAG(last_updated)` to next `time` | Started sessions | Session duration p50 8 s, p95 250 s. Gap between services p50 12 s, p95 60 s (548,688 gaps). Retry gap p50 24 s, p95 119 s (398,333 gaps). Liveness time includes user time | Q8 |
| A17 | Abandoned | Section 3.4 | A4, A5 | Not complete-success, no call for 10 min | Started sessions | Based on the 10-minute rule, not a logged event | Q8 |
| A18 | Time of day | Local hour | `public_bundlesession.time` | Convert UTC to `Africa/Cairo` | 100% | | Q8 |
| A19 | API and service version | Per call | `public_transaction.api_version`, `service_version` | As stored | 100% | Describes the call, not the flow | Q5 |
| A20 | Document type | ID or passport | `meta_data.document_type` on `document_verification`; `service_name` (for example `passport_ocr`) | `JSON_VALUE` | Document verification only (one client) | That `ocr` and `ocr_conf` are always the Egyptian National ID is Unconfirmed | Q16 (fields) |

### 4.2 Available for SDK clients only (server data plus SDK events)

SDK logs cover 9.2% of started sessions (139,981 of 1,529,219) and 18 of 46 clients. `device_type` holds only `android` or `ios`; no web SDK data exists.

| # | Data point | Definition | Source (table.field) | How calculated | Coverage | Limitation | SQL |
|---|---|---|---|---|---|---|---|
| S1 | Channel | iOS or Android | `public_sdkeventlog.device_type` | Join on `bundle_session_id` | SDK sessions | Cannot split API from web SDK | Q13 |
| S2 | Device, OS, SDK version | Context breakdown | `public_sdkeventlog.device_model`, `os_version`, `sdk_version` | As stored | 100% of SDK logs | | Q16 (fields) |
| S3 | Screen funnel and last screen | Screens reached; last non-exit screen of non-success runs | `public_sdkeventaction.screen`, `key`, `timestamp` | Per SDK log | 30 days: OCR Android 146,248 logs, OCR iOS 25,616, liveness Android 13,574, liveness iOS 5,776 | Per log, not deduplicated (7.6% of liveness logs repeat). Android and iOS log steps differently | Q11 |
| S4 | Exit type | Success, user exit, error exit, forced exit, no terminal event | `public_sdkeventaction.key` | `valify_SuccessExitSDK`, `valify_ExitDialogExit`, `valify_ErrorExitSDK`, `valify_ForceExitSDK` | SDK logs | Error exit has no reason field | Q10 |
| S5 | Capture struggle | Manual capture, rescan, challenge failed, fallback | `public_sdkeventaction.key`; `public_sdkeventerror.code` 4201, 4204, 4004, 4205, 7101 | Flag per log | SDK logs | Events differ by platform and SDK version | Q10 |
| S6 | No-call session sub-class | Blocked, system error, opened and left, opened no reason, SDK client with no log | `public_sdkeventerror.code`, `public_sdkeventaction.key` | Section 3.3 plus SDK evidence | SDK clients only | Code lists per class need Product and Engineering sign-off | Q9 |
| S7 | Blocked before first call | SDK gate errors | `public_sdkeventerror.code` 5001, 5002, 5039, 5010, 7004, 7003, 7006, 7008 | Error row in a session with no call | SDK logs | Never logged server-side | Q9 |
| S8 | Returning user | Section 3.6 | `public_sdkeventlog.device_id` (hashed) | Next session, same device and organization, within 7 days | SDK sessions | A device is not a person | Q13, Q15 |
| S9 | Liveness error exit, no reason (D7) | Last event before `ErrorExitSDK` and seconds to exit | `public_sdkeventaction` | Last non-exit event before the first `ErrorExitSDK` | 6,692 logs in 30 days | Reported as is. The 30-second gap after `LookStraightStartRequest` on Android (1,760 logs) is **Not understood** | Q12 |
| S10 | Follow-up session after OCR-only stop | Next session on the same device after a session that stopped after OCR | `public_sdkeventlog.device_id` (hashed) | Section 6.1 | Client G 34.6%, Client H 55.8% of those sessions | Sessions without SDK logs cannot be followed | Q15 |

---

## 5. Expected service order per bundle and product

### 5.1 One expected order per bundle
Rule: the most common ordered service list among complete-success sessions with 2 or more services.

| Bundle | Expected order | Sessions with calls | Follow it fully |
|---|---|---|---|
| Client A | document_verification > liveness_detection > facial_recognition | 357,266 | 46.5% |
| Client G | ocr_conf > liveness_detection > facial_recognition | 36,488 | 42.7% |
| Client L | ocr_conf > facial_recognition > egy_nid_transliteration | 2,122 | 86.7% |
| Client M | ocr > facial_recognition > sanction_shield | 1,985 | 56.9% |
| Client N | ocr > biometrics | 704 | 57.2% |
| Client O | otp > email_otp | 3,615 | 38.9% |

### 5.2 One expected order per product (D1)
Rule: each ordered service list that holds **5% or more of the bundle's complete-success sessions** (30 days) is a product. A list that is the start of a longer product is marked **"Prefix"**: the data cannot tell a planned short product from an early stop.

| Bundle | Product (ordered services) | Complete-success sessions | Share of the bundle's complete-success | All sessions with this list | Note |
|---|---|---|---|---|---|
| Client K | email_otp | 3,536 | 26.5% | 3,757 | |
| Client K | otp | 3,077 | 23.0% | 3,324 | |
| Client K | sanction_shield | 1,651 | 12.4% | 1,651 | |
| Client K | ocr > liveness_detection > facial_recognition | 1,598 | 12.0% | 1,621 | |
| Client K | cso_validation > ntra_validation | 1,520 | 11.4% | 1,520 | |
| Client K | ocr | 1,092 | 8.2% | 1,193 | Prefix |
| Client J (shop bundle) | ocr | 3,998 | 46.5% | 4,185 | Prefix |
| Client J (shop bundle) | liveness_detection > facial_recognition | 2,668 | 31.1% | 2,778 | |
| Client J (shop bundle) | liveness_detection | 1,131 | 13.2% | 3,245 | Prefix |
| Client J (shop bundle) | ocr > liveness_detection > facial_recognition | 505 | 5.9% | 527 | |
| Client J (API bundle) | liveness_detection > facial_recognition | 2,428 | 45.3% | 2,541 | |
| Client J (API bundle) | ocr | 2,332 | 43.5% | 2,704 | |
| Client J (API bundle) | liveness_detection | 596 | 11.1% | 1,749 | Prefix |
| Client H | ocr | 1,977 | 31.1% | 2,220 | Prefix. T1: often followed by a liveness session on the same device |
| Client H | ocr > liveness_detection > facial_recognition | 1,815 | 28.6% | 1,890 | |
| Client H | liveness_detection > facial_recognition | 1,738 | 27.3% | 1,902 | |
| Client H | passport_ocr | 385 | 6.1% | 422 | |

Below the 5% line, "ocr > liveness_detection" is marked complete-success in 305 of 406 sessions (Client K), 289 of 437 (Client J shop) and 228 of 659 (Client H). Session status does not require the last step.

---

## 6. Results of T1 to T4

### 6.1 T1. OCR-only check (Clients G, H)
Sessions whose first call is OCR, started 2026-11-02 to 2026-12-01. Gaps run from the end of the last OCR call. "Next session" = next session of the same organization on the same hashed device.

**Same session.**

| | Client G (`ocr_conf`) | Client H (`ocr`) |
|---|---|---|
| Continued to another service in the same session | 23,746 | 2,549 |
| Gap to that next call, p50 / p95 | 12 s / 34 s | 6 s / 13 s |
| Stopped after OCR (no later call in the session, by definition) | 6,936 | 2,220 |
| of which marked complete-success | 3,116 | 1,977 |
| of which OCR never succeeded | 215 | 40 |

**Next session on the same device (stopped sessions only).**

| Gap to next session | Client G | Client H |
|---|---|---|
| Stopped sessions with SDK logs | 2,399 (34.6%) | 1,238 (55.8%) |
| Overlap (next session started before OCR ended) | 34 | 0 |
| 0 to 60 s | 566 | 961 |
| 1 to 10 min | 1,053 | 154 |
| 10 to 60 min | 117 | 14 |
| 1 to 24 h | 112 | 5 |
| 1 to 7 days | 54 | 6 |
| None within 7 days | 463 (19.3%) | 98 (7.9%) |
| Median gap | 106 s | 27 s |
| Next session within 10 min starts with OCR again | 1,619 (all of them) | 122 |
| Next session within 10 min starts with another service | 0 | 993 |
| Most common next-session services (within 24 h) | full flow 821; `ocr_conf` only 565; `ocr_conf` + liveness 496 | face + liveness 775; liveness only 220; ocr 81 |

**Verdict on D2: not supported by the data for SDK-linked sessions.**
- **Client H:** 80.2% of OCR-only sessions with SDK logs (993 of 1,238) are followed within 10 minutes by a new session that starts with liveness. Among the complete-success ones, 1,024 of 1,106 have a next session within 10 minutes (931 within 60 s). The data shows one journey split across two sessions, not OCR-only use.
- **Client G:** 67.5% (1,619 of 2,399) start a new session within 10 minutes, and every one of those starts with OCR again. The data shows a restart, not OCR-only use. 19.3% have no new session within 7 days.
- **Unconfirmed** for sessions without SDK logs: 65.4% of Client G's and 44.2% of Client H's OCR-only sessions.

### 6.2 T2. Empty liveness calls (D4)
Filter: `liveness_detection`, `api_version = 'v2'`, `service_version = '3'`, `status = false`, `error_codes = '{}'`, `ml_errors = '{}'`. 30 days: **121,196 calls, 11 bundles.**

**20 sample transaction IDs** (spread across clients and dates). All 20: `api_version` v2, `service_version` 3, `status` false, `error_codes` `{}`, `ml_errors` `{}`. Duration = `last_updated` minus `time`, whole seconds (both are stored to the second).

| # | Transaction ID | Client | Date | Duration (s) | `actions` items | `instruction_count` | Null verdict keys |
|---|---|---|---|---|---|---|---|
| 1 | 28281561 | A | 2026-11-02 | 0 | 3 | 3 | Set N11 |
| 2 | 28517687 | A | 2026-11-06 | 0 | 3 | 3 | Set N11 |
| 3 | 29630995 | A | 2026-11-19 | 1 | 3 | 3 | Set N11 |
| 4 | 29670798 | A | 2026-11-19 | 0 | 3 | 3 | Set N11 |
| 5 | 29915739 | A | 2026-11-22 | 0 | 3 | 3 | Set N11 |
| 6 | 30581716 | A | 2026-11-30 | 0 | 3 | 3 | Set N11 |
| 7 | 28478211 | J (shop bundle) | 2026-11-06 | 0 | 4 | 4 | Set N11 |
| 8 | 29954550 | J (shop bundle) | 2026-11-23 | 0 | 2 | 4 | Set N11 |
| 9 | 28753199 | H | 2026-11-09 | 0 | 1 | 2 | Set N11 |
| 10 | 29686623 | H | 2026-11-20 | 0 | 1 | 2 | Set N11 |
| 11 | 30141252 | H | 2026-11-25 | 0 | null | null | Set N13 |
| 12 | 29235463 | J (API bundle) | 2026-11-15 | 0 | null | null | Set N13 |
| 13 | 29683890 | J (API bundle) | 2026-11-20 | 0 | 1 | 2 | Set N11 |
| 14 | 28607139 | I | 2026-11-07 | 0 | 2 | 3 | Set N11 |
| 15 | 28708153 | Unlisted bundle 1 | 2026-11-09 | 0 | 4 | 4 | Set N11 |
| 16 | 30213098 | K | 2026-11-25 | 0 | 4 | 4 | Set N11 |
| 17 | 30042733 | O | 2026-11-24 | 0 | 3 | 4 | Set N11 |
| 18 | 28742686 | Unlisted bundle 2 | 2026-11-09 | 0 | 4 | 4 | Set N11 |
| 19 | 29962932 | Unlisted bundle 3 | 2026-11-23 | 0 | 4 | 3 | Set N11 |
| 20 | 29242943 | Unlisted bundle 4 | 2026-11-15 | 0 | 4 | 4 | Set N11 |

- **Set N11** (11 keys null): `face_match_performed`, `is_similar`, `liveness_ml_confidance`, `liveness_ml_status`, `liveness_status`, `performed_instructions`, `sdk_liveness_status`, `validator`, `validator_uuid`, `workspace_uuid`, `yolo`. Only `actions` and `instruction_count` hold values.
- **Set N13** (13 keys null): Set N11 plus `actions` and `instruction_count`.

**Shared patterns (all 121,196 calls).**

| Pattern | Calls | Bundles |
|---|---|---|
| Set N11 | 120,401 | 11 |
| Set N13 | 793 | 7 |
| 10 keys null, `performed_instructions` filled, 109 to 128 s | 2 | 1 |
| `actions` count equals `instruction_count` | 112,773 | Client A 110,904 (all of Client A's), others 1,869 |
| `actions` count lower than `instruction_count` | 7,538 | None from Client A |
| `actions` count higher than `instruction_count` | 92 | None from Client A |
| `actions` null | 793 | None from Client A |
| Duration 0 s / 1 to 5 s / over 5 s | 109,343 / 11,826 / 27 | |

Calls per client: A 110,904 (91.5%), J shop 3,597, H 2,502, J API 1,928, I 862, Unlisted 1 558, K 553, O 132 (first seen 2026-11-18), Unlisted 2 80, Unlisted 3 77, Unlisted 4 3. `meta_data` length is 321 to 365 characters on all of them. Client A's calls always have `instruction_count` 3.

Not in D4's scope, same "no code, no verdict" shape: v1.1 / service_version 2: 4,292 (1 bundle, p50 0 s); v2.1 / 3: 4,212 (7 bundles, p50 19 s); v2.1 / 4: 75.

### 6.3 T3. Sessions marked failed with a successful last call (D8)
Population: complete-failed sessions whose last call has API success and none of the negative decisions used in Round 2 (liveness fail, face not similar, document DECLINED, FAILED or PENDING). **82,067 sessions.** Every decision key on the last call was checked.

**By last service.**

| Last service | Sessions | Decision fields found on the last call | Count with a negative decision |
|---|---|---|---|
| ocr | 52,422 | No decision field. `nid_match`, `front_data_validity`, `back_data_validity`, `expired` null on all. Side: front only 43,243, back only 5,778, both 3,401 | 0 |
| root_of_trust_iscore_person_inquiry | 19,095 | `is_match` true 18,233, false 862. `historical_result` **true on all 19,095**. `national_id_check` null, `national_id_check_desc`, `external_error_code` and `external_message` empty on all | 862 |
| liveness_detection | 5,106 | `liveness_status`, `liveness_ml_status`, `sdk_liveness_status`, `is_similar` true on 5,100; null on 6 | 0 |
| ocr_conf | 3,521 | `front_data_validity` false 175; `back_data_validity` false 496; `expired` true 26 (some overlap) | 652 |
| facial_recognition | 1,454 | `is_similar` true 1,443, null 11 | 0 |
| egy_nid_transliteration | 202 | No decision field | 0 |
| document_verification | 151 | `core_bridge.outcome` APPROVED on all; `meta_data.error_code` empty | 0 |
| biometrics | 64 | `liveness_status`, `is_similar` true on all | 0 |
| sanction_shield | 15 | `is_match` true 9 (a match), false 6; `status` "done" | 9 |
| otp | 13 | last attempt `verified` true 12 | 0 |
| ntra_validation | 13 | `historical_result` false | 0 |
| cso_validation | 7 | `historical_result` false | 0 |
| email_otp | 4 | | 0 |

**What explains them.**

| Group | Sessions | Detail |
|---|---|---|
| Negative decision on the last call | **1,523** | Identity inquiry `is_match` false 862 (Client D); `ocr_conf` validity negative 652 (Client G 526, Unlisted 125, Client L 1); sanction `is_match` true 9 (Client M) |
| `historical_result` = true, identity inquiry (sub-class 7a) | **18,233** | All Client D. In Client D's complete sessions ending on this call, `historical_result` is true in all 19,095 failed sessions and in 0 of 71,939 successful ones. The field separates the two groups. **What the field means is Unconfirmed**; it is not called a decision here |
| Next expected step never called | **51,123** | OCR front side only, back side never called in the session 43,230 (Client E 35,678, Client B 4,595, Client F 2,572, others); `ocr_conf` front only, back never called 2,630 (Client G); liveness passed, face match never called 5,100 (Client A); document APPROVED, liveness never called 151 (Client A); otp verified, email_otp never called 12 (Client O) |
| **Unexplained** | **11,188** | OCR back-side or both-sides call last 9,179 (Client C 2,860, Client B 3,840, Client F 1,502, others) plus 13 front calls after an earlier back call; face match `is_similar` true 1,454 (Client G 1,121, Client A 131, Client H 54); `ocr_conf` with no negative field 239 (Client G); transliteration 202 (Client L); biometrics 64 (Unlisted); cso and ntra `historical_result` false 20; sanction `is_match` false 6; liveness with null verdict 6; email_otp 4; otp 1 |

**Context, not an explanation.** The same patterns also appear in complete-success sessions: 3,268 end on an OCR front-only call with no back side; 2,314 Client A sessions end on liveness with no face match; 4,093 end on an otp whose last attempt is `verified` false; 1,009 end on a sanction match. Session status does not follow from these fields alone.

**D8 result:** "API success, negative decision" fits 1,523 of 82,067 (1.9%). 18,233 more follow one field (`historical_result`) whose meaning is Unconfirmed. 51,123 stopped before the next expected step. 11,188 remain unexplained.

### 6.4 T4. Weekly summary table (D3), not created
Two tables. Each weekly run rewrites the last 8 days (one day of overlap so sessions that cross midnight are complete).

**Table 1: `journey_call_weekly`, one row per call.**

| Field | Source |
|---|---|
| `transaction_id`, `bundle_session_id`, `organization_name`, `bundle_name`, `service_name` | `public_transaction` |
| `api_status` (BOOL), `error_code` | `status`; `REGEXP_EXTRACT(error_codes, ...)` |
| `api_version`, `service_version` | as stored |
| `started_at`, `ended_at` | parsed `time`, `last_updated` |
| `liveness_status`, `is_similar`, `document_outcome`, `document_failure_code`, `is_match`, `historical_result`, `front_data_validity`, `back_data_validity`, `expired`, `otp_last_verified`, `document_type` | `meta_data`, `ml_errors` |
| `ocr_side` (front, back, both, none) | `meta_data.front_url`, `back_url` |
| `is_empty_liveness` (BOOL) | Section 3.7, class 3 |
| `decision` (pass, negative, none) | Section 3.7, class 4 rules |

Partition by `DATE(started_at)` (daily partitions). Cluster by `organization_name`, `bundle_name`, `service_name`.

**Table 2: `journey_session_weekly`, one row per session.**

| Field | Source |
|---|---|
| `session_id`, `bundle_session_id`, `organization_name`, `bundle_name`, `session_status` | `public_bundlesession` |
| `created_at`, `ended_at`, `started` (BOOL), `abandoned` (BOOL) | Section 3 |
| `ordered_services`, `product`, `last_step`, `first_step_not_reached` | Table 1 + Section 5 |
| `end_reason_class` | Section 3.7 |
| `has_sdk_log`, `device_type`, `os_version`, `sdk_version`, `device_hash` (SHA-256), `sdk_exit_type`, `sdk_last_screen`, `no_call_subclass` | `public_sdkeventlog`, `public_sdkeventaction`, `public_sdkeventerror` |

Partition by `DATE(created_at)`. Cluster by `organization_name`, `bundle_name`.

**Expected scan per run (dry runs, 8-day window, 2026-12-03).** The source tables are not partitioned, so the bytes do not depend on the window.

| Source read | Bytes per run |
|---|---|
| `public_transaction` (with `meta_data`, `ml_errors`) | 19.1 GB |
| `public_bundlesession` | 3.6 GB |
| `public_sdkeventlog` + `public_sdkeventaction` + `public_sdkeventerror` | 7.9 GB |
| **Total per weekly run** | **about 30.7 GB** (about 133 GB a month) |

Creating the tables needs a service account with write access to a dataset. This project has none today. The tables were not created.

---

## 7. Tested SQL

All queries ran on 2026-12-03. Bundle names are replaced with placeholders such as `<bundle of Client G>`. Queries that output masked labels used a `CASE` map from bundle name to letter; that map is shown as `<mask map>` and is kept outside this file.

| Query | Data points |
|---|---|
| Q1 | A1, A2, A5, A6 |
| Q2 | A7, A8, A9 |
| Q3 | A12, A13, A14 |
| Q4 | A13, A14, T3 |
| Q5 | A15, A19, T2 |
| Q6 | A10 (OCR side) |
| Q7 | A10, A11 |
| Q8 | A3, A4, A16, A17, A18 |
| Q9 | S6, S7 |
| Q10 | S4, S5 |
| Q11 | S3 |
| Q12 | S9 |
| Q13 | S1, S8 |
| Q14 | A8 (D1 products) |
| Q15 | S8, S10, T1 |
| Q16 | T4, A20, S2 |

### Q1. Session outcome, started vs initiated not started (about 3.7 GB)
```sql
WITH bs AS (
  SELECT CAST(session_id AS STRING) AS sid, bundle_name,
         CASE WHEN is_ended = 'False' THEN 'open'
              WHEN is_complete = 'True' AND status = 'True' THEN 'complete_success'
              WHEN is_complete = 'True' THEN 'complete_failed'
              ELSE 'ended_not_complete' END AS outcome
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment = 'production' AND SUBSTR(time, 1, 10) BETWEEN '2026-11-02' AND '2026-12-01'),
tx AS (
  SELECT DISTINCT bundle_session_id AS sid
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment = 'production' AND SUBSTR(time, 1, 10) BETWEEN '2026-11-02' AND '2026-12-08')
SELECT bundle_name, COUNT(*) AS sessions,
       COUNTIF(tx.sid IS NULL) AS initiated_not_started,
       COUNTIF(tx.sid IS NOT NULL AND outcome = 'complete_success') AS complete_success,
       COUNTIF(tx.sid IS NOT NULL AND outcome = 'complete_failed') AS complete_failed,
       COUNTIF(tx.sid IS NOT NULL AND outcome = 'ended_not_complete') AS ended_not_complete,
       COUNTIF(outcome = 'open') AS still_open
FROM bs LEFT JOIN tx USING (sid)
GROUP BY bundle_name ORDER BY sessions DESC LIMIT 10
```

### Q2. Expected order per bundle and sessions on the path (about 3 GB)
```sql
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
SELECT j.bundle_name, top.expected, COUNT(*) sessions_with_calls,
  COUNTIF(j.s = top.expected) follows_expected,
  COUNTIF(STARTS_WITH(top.expected, j.s) AND j.s != top.expected) stopped_early_on_path,
  COUNTIF(NOT STARTS_WITH(top.expected, j.s)) off_path
FROM j JOIN top USING(bundle_name)
GROUP BY 1,2 ORDER BY sessions_with_calls DESC
```

### Q3. End reason from the last call (about 18 GB)
```sql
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
Class 3 of Section 3.7 (empty liveness) is split from "API failure, no code" with the Q5 filter. The extra negative decisions of Section 3.7 come from Q4.

### Q4. T3: decision context of the last call in complete sessions (about 18.4 GB)
```sql
WITH bs AS (
  SELECT CAST(session_id AS STRING) sid, IF(status='True','complete_success','complete_failed') outcome,
    <mask map> client
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'
    AND is_ended!='False' AND is_complete='True'),
t AS (
  SELECT bundle_session_id sid, service_name, status, time,
    LOWER(JSON_VALUE(meta_data,'$.liveness_status')) ls, LOWER(JSON_VALUE(meta_data,'$.is_similar')) sim,
    JSON_VALUE(ml_errors,'$.core_bridge.outcome') dv,
    LOWER(JSON_VALUE(meta_data,'$.is_match')) im, LOWER(JSON_VALUE(meta_data,'$.historical_result')) hr,
    JSON_VALUE(meta_data,'$.front_url') IS NOT NULL fu, JSON_VALUE(meta_data,'$.back_url') IS NOT NULL bu,
    LOWER(JSON_VALUE(meta_data,'$.front_data_validity')) fdv, LOWER(JSON_VALUE(meta_data,'$.back_data_validity')) bdv,
    LOWER(JSON_VALUE(meta_data,'$.expired')) ex,
    LOWER(JSON_VALUE(ARRAY_REVERSE(JSON_QUERY_ARRAY(meta_data,'$.attempts'))[SAFE_OFFSET(0)], '$.verified')) otp_v
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-08'),
ss AS (
  SELECT sid, ARRAY_AGG(t ORDER BY time DESC LIMIT 1)[OFFSET(0)] l,
    LOGICAL_OR(service_name IN ('ocr','ocr_conf') AND bu) any_back
  FROM t GROUP BY sid),
j AS (SELECT bs.*, ss.* EXCEPT(sid) FROM bs JOIN ss USING(sid)),
grp AS (
  SELECT * FROM j WHERE l.status AND NOT (IFNULL(l.ls,'')='false')
    AND NOT (l.service_name IN ('facial_recognition','biometrics') AND IFNULL(l.sim,'')='false')
    AND IFNULL(l.dv,'') NOT IN ('DECLINED','FAILED','PENDING')
    AND NOT (l.service_name='document_verification' AND l.dv IS NULL))
SELECT outcome, l.service_name svc,
  CASE
    WHEN l.service_name IN ('ocr','ocr_conf') THEN CONCAT('side=',
       CASE WHEN l.fu AND l.bu THEN 'both' WHEN l.fu THEN 'front' WHEN l.bu THEN 'back' ELSE 'none' END,
       ' back_seen_in_session=', CAST(any_back AS STRING),
       IF(l.service_name='ocr_conf', CONCAT(' neg_validity=',
          CAST(IFNULL(l.fdv,'')='false' OR IFNULL(l.bdv,'')='false' OR IFNULL(l.ex,'')='true' AS STRING)), ''))
    WHEN l.service_name IN ('root_of_trust_iscore_person_inquiry','sanction_shield','cso_validation','ntra_validation')
      THEN CONCAT('is_match=', IFNULL(l.im,'null'), ' hist=', IFNULL(l.hr,'null'))
    WHEN l.service_name IN ('otp','email_otp') THEN CONCAT('last_attempt_verified=', IFNULL(l.otp_v,'null'))
    ELSE 'n/a' END detail,
  COUNT(*) sessions, APPROX_TOP_COUNT(client, 3) top_clients
FROM grp
GROUP BY 1,2,3 HAVING sessions >= 5 ORDER BY svc, outcome, sessions DESC
```
A second run of the same population listed every top-level key of `meta_data`, `ml_errors` and `error_codes` per last service (`JSON_KEYS(SAFE.PARSE_JSON(meta_data), 1)`) and counted values of `nid_match`, `national_id_check`, `national_id_check_desc`, `external_error_code` and `external_message` (text fields as "empty" or "has text" only).

### Q5. T2: empty liveness samples and patterns (about 18.5 GB)
```sql
WITH t AS (
  SELECT transaction_id, SUBSTR(time,1,10) d, api_version, service_version, status, <mask map> client,
    TIMESTAMP_DIFF(SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(last_updated,1,19),'UTC'),
                   SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time,1,19),'UTC'), SECOND) dur_s,
    SAFE.PARSE_JSON(meta_data) j
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'
    AND service_name='liveness_detection' AND status=false AND error_codes='{}' AND ml_errors='{}'
    AND api_version='v2' AND service_version='3'),
k AS (
  SELECT *, JSON_TYPE(j.actions) actions_type, ARRAY_LENGTH(JSON_QUERY_ARRAY(j.actions)) actions_len,
    TO_JSON_STRING(j.instruction_count) instr,
    ARRAY_LENGTH(ARRAY(SELECT x FROM UNNEST(JSON_KEYS(j,1)) x WHERE JSON_TYPE(j[x])='null')) n_null_keys,
    ROW_NUMBER() OVER (PARTITION BY client ORDER BY FARM_FINGERPRINT(CAST(transaction_id AS STRING))) rn,
    COUNT(*) OVER (PARTITION BY client) client_n
  FROM t)
SELECT 'sample' kind, client, CAST(transaction_id AS STRING) tx, d, api_version, service_version,
  CAST(status AS STRING) status, dur_s, actions_type, actions_len, instr, n_null_keys, client_n
FROM k WHERE rn <= CASE WHEN client_n > 10000 THEN 4 WHEN client_n > 1000 THEN 2 ELSE 1 END
UNION ALL
SELECT 'group', client, NULL, CONCAT(MIN(d),' to ',MAX(d)), NULL, NULL, NULL, APPROX_QUANTILES(dur_s,100)[OFFSET(50)],
  STRING_AGG(DISTINCT actions_type), MAX(actions_len), STRING_AGG(DISTINCT instr LIMIT 5), MAX(n_null_keys), COUNT(*)
FROM k GROUP BY client
ORDER BY kind, client_n DESC, d
```
The null-key sets came from a run of the same filter grouping by
`ARRAY_TO_STRING(ARRAY(SELECT x FROM UNNEST(JSON_KEYS(j,1)) x WHERE JSON_TYPE(j[x])='null' ORDER BY x), ',')`.

### Q6. OCR side vs true retry (about 16 GB)
```sql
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
  COUNTIF(fb>=1 AND f=0 AND b=0) single_call_both_sides
FROM s GROUP BY 1
```

### Q7. Attempts per service and API success (about 2.1 GB)
```sql
WITH a AS (
  SELECT bundle_session_id sid, service_name, COUNT(*) n, COUNTIF(status) ok
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'
  GROUP BY 1,2)
SELECT service_name, COUNT(*) svc_sessions, ROUND(AVG(n),2) avg_attempts,
  ROUND(100*COUNTIF(n>1)/COUNT(*),1) pct_retried, MAX(n) max_attempts,
  ROUND(100*COUNTIF(ok=0)/COUNT(*),1) pct_never_succeeded
FROM a GROUP BY 1 HAVING svc_sessions > 1000 ORDER BY svc_sessions DESC
```

### Q8. Timing and the abandonment rule (about 4.2 GB)
```sql
WITH bs AS (
  SELECT CAST(session_id AS STRING) sid, SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time,1,19),'UTC') created
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'),
t AS (
  SELECT bundle_session_id sid, service_name,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time,1,19),'UTC') ts,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(last_updated,1,19),'UTC') te
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-08'),
j AS (
  SELECT t.*, bs.created,
    LAG(t.te) OVER (PARTITION BY t.sid ORDER BY t.ts) prev_end,
    LAG(t.service_name) OVER (PARTITION BY t.sid ORDER BY t.ts) prev_svc
  FROM t JOIN bs USING(sid)),
s AS (SELECT sid, MIN(created) created, MAX(te) ended, MAX(TIMESTAMP_DIFF(ts, created, SECOND)) last_call_after_create FROM j GROUP BY sid)
SELECT
  (SELECT COUNT(*) FROM s) sessions_with_calls,
  (SELECT APPROX_QUANTILES(TIMESTAMP_DIFF(ended, created, SECOND),100)[OFFSET(50)] FROM s) p50_session_duration_s,
  (SELECT APPROX_QUANTILES(TIMESTAMP_DIFF(ended, created, SECOND),100)[OFFSET(95)] FROM s) p95_session_duration_s,
  (SELECT COUNTIF(last_call_after_create > 600) FROM s) sessions_with_call_over_10m_after_create,
  (SELECT APPROX_QUANTILES(last_call_after_create,1000)[OFFSET(999)] FROM s) p999_last_call_after_create_s,
  (SELECT COUNT(*) FROM j WHERE prev_svc IS NOT NULL AND prev_svc != service_name) service_gaps,
  (SELECT APPROX_QUANTILES(TIMESTAMP_DIFF(ts, prev_end, SECOND),100)[OFFSET(50)] FROM j WHERE prev_svc != service_name) p50_service_gap_s,
  (SELECT APPROX_QUANTILES(TIMESTAMP_DIFF(ts, prev_end, SECOND),100)[OFFSET(95)] FROM j WHERE prev_svc != service_name) p95_service_gap_s,
  (SELECT COUNT(*) FROM j WHERE prev_svc = service_name) retry_gaps,
  (SELECT APPROX_QUANTILES(TIMESTAMP_DIFF(ts, prev_end, SECOND),100)[OFFSET(50)] FROM j WHERE prev_svc = service_name) p50_retry_gap_s,
  (SELECT APPROX_QUANTILES(TIMESTAMP_DIFF(ts, prev_end, SECOND),100)[OFFSET(95)] FROM j WHERE prev_svc = service_name) p95_retry_gap_s
```
Result: 1,529,219 started sessions; duration p50 8 s, p95 250 s; 30 sessions with a call over 10 minutes after creation; p99.9 580 s.

### Q9. No-call sessions by SDK evidence (about 11 GB)
```sql
WITH bs AS (
  SELECT CAST(session_id AS STRING) sid, bundle_session_id, organization_name org, bundle_name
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
ac AS (SELECT sdk_event_log_id lid, COUNT(*) n_actions, LOGICAL_OR(key IN ('valify_ExitDialogExit')) user_exit
       FROM `valify-cloud.valifyanalytics.public_sdkeventaction`
       WHERE environment='production' AND timestamp >= '2026-11-01' AND timestamp < '2026-12-03' GROUP BY 1),
sdk AS (
  SELECT lg.bundle_session_id, LOGICAL_OR(IFNULL(er.gate,false)) gate, LOGICAL_OR(IFNULL(er.sys,false)) sys,
         SUM(IFNULL(ac.n_actions,0)) n_actions, LOGICAL_OR(IFNULL(ac.user_exit,false)) user_exit
  FROM lg, UNNEST(lids) lid LEFT JOIN er ON er.lid=lid LEFT JOIN ac ON ac.lid=lid GROUP BY 1),
sdk_orgs AS (SELECT DISTINCT b.organization_name org FROM lg JOIN `valify-cloud.valifyanalytics.public_bundlesession` b USING(bundle_session_id) WHERE b.environment='production')
SELECT bs.bundle_name,
  CASE
    WHEN sdk.bundle_session_id IS NOT NULL AND sdk.gate THEN '1 blocked before first call'
    WHEN sdk.bundle_session_id IS NOT NULL AND sdk.sys THEN '2 system or network error before first call'
    WHEN sdk.bundle_session_id IS NOT NULL AND sdk.user_exit THEN '3 opened and left (exit dialog)'
    WHEN sdk.bundle_session_id IS NOT NULL AND sdk.n_actions > 0 THEN '4 opened, no call, no reason'
    WHEN sdk.bundle_session_id IS NOT NULL THEN '5 SDK log, no events'
    WHEN so.org IS NOT NULL THEN '6 SDK client, no SDK log'
    ELSE '7 API-only client, no evidence' END cls,
  COUNT(*) sessions
FROM bs LEFT JOIN tx USING(sid) LEFT JOIN sdk USING(bundle_session_id) LEFT JOIN sdk_orgs so USING(org)
WHERE tx.sid IS NULL
GROUP BY 1,2 HAVING sessions >= 100 ORDER BY 1, 3 DESC
```

### Q10. SDK exit type and capture struggle (about 6 GB)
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

### Q11. SDK screen funnel and last screen (about 8.7 GB)
```sql
WITH l AS (SELECT CAST(event_log_id AS STRING) lid, service, device_type
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE environment='production' AND SUBSTR(created_at,1,10) BETWEEN '2026-11-02' AND '2026-12-01'),
e AS (SELECT sdk_event_log_id lid, key, screen, timestamp ts, event_action_id
  FROM `valify-cloud.valifyanalytics.public_sdkeventaction`
  WHERE environment='production' AND timestamp >= '2026-11-02' AND timestamp < '2026-12-03'),
j AS (SELECT l.service, l.device_type, e.* FROM e JOIN l USING(lid)),
per_log AS (
  SELECT service, device_type, lid, LOGICAL_OR(key='valify_SuccessExitSDK') ok,
    ARRAY_AGG(IF(key IN ('valify_SuccessExitSDK','valify_ErrorExitSDK','valify_ForceExitSDK','valify_ExitDialogExit'), NULL, screen)
      IGNORE NULLS ORDER BY ts DESC, event_action_id DESC LIMIT 1)[SAFE_OFFSET(0)] last_screen,
    ARRAY_AGG(DISTINCT screen IGNORE NULLS) screens
  FROM j GROUP BY 1,2,3),
tot AS (SELECT service, device_type, COUNT(*) logs, COUNTIF(NOT ok) non_success FROM per_log GROUP BY 1,2)
SELECT p.service, p.device_type, s screen, ANY_VALUE(tot.logs) logs, ANY_VALUE(tot.non_success) non_success,
  ROUND(100*COUNT(*)/ANY_VALUE(tot.logs),1) pct_reached,
  COUNTIF(NOT p.ok AND p.last_screen = s) last_screen_of_non_success
FROM per_log p, UNNEST(p.screens) s JOIN tot USING(service, device_type)
GROUP BY 1,2,3 HAVING COUNT(*) >= 500 ORDER BY 1,2,pct_reached DESC
```
Result, last screen of non-success runs: OCR Android front camera 26,630 of 51,239; OCR iOS tutorial 3,325 and front camera 2,725 of 7,039; liveness Android detection 3,256 of 7,109; liveness iOS camera 2,802 of 3,335. These differ slightly from Round 2 because this query ignores the screen of exit events and orders ties by `event_action_id`.

### Q12. Liveness ErrorExitSDK with no reason: last event and time to exit (D7)
```sql
WITH l AS (SELECT CAST(event_log_id AS STRING) lid, device_type, bundle_session_id
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE environment='production' AND SUBSTR(created_at,1,10) BETWEEN '2026-11-02' AND '2026-12-01' AND service='liveness'),
e AS (SELECT sdk_event_log_id lid, key, screen, timestamp ts, event_action_id
  FROM `valify-cloud.valifyanalytics.public_sdkeventaction`
  WHERE environment='production' AND timestamp >= '2026-11-02' AND timestamp < '2026-12-03'),
err AS (SELECT DISTINCT sdk_event_log_id lid FROM `valify-cloud.valifyanalytics.public_sdkeventerror`
  WHERE environment='production' AND timestamp >= '2026-11-02' AND timestamp < '2026-12-03'),
j AS (SELECT l.device_type, l.bundle_session_id, e.* FROM e JOIN l USING(lid)),
target AS (SELECT lid FROM j GROUP BY lid
  HAVING LOGICAL_OR(key='valify_ErrorExitSDK') AND NOT LOGICAL_OR(key='valify_SuccessExitSDK')),
first_exit AS (SELECT lid, MIN(ts) exit_ts FROM j WHERE key='valify_ErrorExitSDK' GROUP BY 1),
before AS (
  SELECT j.device_type, j.lid, fe.exit_ts,
    ARRAY_AGG(STRUCT(j.key, j.screen, j.ts) ORDER BY j.ts DESC, j.event_action_id DESC LIMIT 1)[SAFE_OFFSET(0)] last_ev
  FROM j JOIN target USING(lid) JOIN first_exit fe USING(lid)
  WHERE j.ts <= fe.exit_ts AND j.key NOT IN ('valify_ErrorExitSDK','valify_ForceExitSDK')
  GROUP BY 1,2,3)
SELECT bf.device_type, IFNULL(bf.last_ev.key,'(no event before exit)') last_event_before_exit, bf.last_ev.screen,
  COUNT(*) logs, COUNTIF(err.lid IS NOT NULL) with_sdk_error,
  APPROX_QUANTILES(TIMESTAMP_DIFF(bf.exit_ts, bf.last_ev.ts, SECOND),100)[OFFSET(50)] p50_secs_to_exit
FROM before bf LEFT JOIN err USING(lid)
GROUP BY 1,2,3 HAVING logs >= 50 ORDER BY logs DESC
```
Result (Round 2): during a challenge 3,711 (55%); camera frames arriving 1,155; before liveness started 954; after the result came back 872. Only 3 have an SDK error row.

### Q13. Returning user and devices over 20 sessions (about 2.4 GB)
```sql
WITH b AS (
  SELECT bundle_session_id, organization_name org, (is_complete='True' AND status='True') ok,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time,1,19),'UTC') t0
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'),
d AS (
  SELECT bundle_session_id, ANY_VALUE(TO_HEX(SHA256(device_id))) dev
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE environment='production' AND SUBSTR(created_at,1,10) BETWEEN '2026-11-01' AND '2026-12-02' GROUP BY 1),
j AS (SELECT b.*, d.dev, COUNT(*) OVER (PARTITION BY d.dev, b.org) dev_sessions FROM b JOIN d USING(bundle_session_id)),
n AS (SELECT *, LEAD(t0) OVER w nt0, LEAD(ok) OVER w nok FROM j WINDOW w AS (PARTITION BY dev, org ORDER BY t0))
SELECT ok this_session_complete_success, COUNT(*) sessions,
  ROUND(100*COUNTIF(dev_sessions > 20)/COUNT(*),1) pct_on_device_over_20,
  COUNTIF(TIMESTAMP_DIFF(nt0,t0,SECOND) <= 604800) next_session_7d,
  COUNTIF(TIMESTAMP_DIFF(nt0,t0,SECOND) <= 604800 AND nok) next_session_7d_success,
  APPROX_QUANTILES(IF(TIMESTAMP_DIFF(nt0,t0,SECOND) <= 604800, TIMESTAMP_DIFF(nt0,t0,SECOND), NULL),100)[OFFSET(50)] p50_s_to_next
FROM n WHERE t0 < '2026-11-25'
GROUP BY 1 ORDER BY 1
```
The per-client share on devices over 20 sessions (0.0% to 5.3%) comes from the Round 2 query M3b.

### Q14. D1 products per bundle (about 4.6 GB)
```sql
WITH bs AS (
  SELECT CAST(session_id AS STRING) sid, <mask map> client, (is_complete='True' AND status='True') ok
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-01'
    AND bundle_name IN ('<bundle of Client K>','<shop bundle of Client J>','<API bundle of Client J>','<bundle of Client H>')),
t AS (
  SELECT bundle_session_id sid, service_name, MIN(time) t0
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-02' AND '2026-12-08'
    AND bundle_name IN ('<bundle of Client K>','<shop bundle of Client J>','<API bundle of Client J>','<bundle of Client H>')
  GROUP BY 1,2),
seq AS (SELECT sid, STRING_AGG(service_name, ' > ' ORDER BY t0) s FROM t GROUP BY 1),
j AS (SELECT bs.*, seq.s FROM bs JOIN seq USING(sid)),
agg AS (SELECT client, s, COUNTIF(ok) ok_sessions, COUNT(*) all_sessions FROM j GROUP BY 1,2),
tot AS (SELECT client, SUM(ok_sessions) tot_ok FROM agg GROUP BY 1)
SELECT client, s ordered_services, ok_sessions, all_sessions, ROUND(100*ok_sessions/tot_ok,1) pct_of_client_success
FROM agg JOIN tot USING(client)
QUALIFY ROW_NUMBER() OVER (PARTITION BY client ORDER BY ok_sessions DESC) <= 8
ORDER BY client, ok_sessions DESC
```

### Q15. T1: what follows an OCR-only session (about 6.7 GB)
```sql
WITH b AS (
  SELECT CAST(session_id AS STRING) sid, bundle_session_id, bundle_name, organization_name org,
    (is_complete='True' AND status='True') ok
  FROM `valify-cloud.valifyanalytics.public_bundlesession`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-10-25' AND '2026-12-08'
    AND bundle_name IN ('<bundle of Client G>','<bundle of Client H>')),
t AS (
  SELECT bundle_session_id sid, service_name, status,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(time,1,19),'UTC') ts,
    SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S', SUBSTR(last_updated,1,19),'UTC') te
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-10-25' AND '2026-12-08'
    AND bundle_name IN ('<bundle of Client G>','<bundle of Client H>')),
s AS (
  SELECT sid, ARRAY_AGG(service_name ORDER BY ts LIMIT 1)[OFFSET(0)] first_svc, MIN(ts) t0,
    MAX(IF(service_name IN ('ocr','ocr_conf'), te, NULL)) ocr_end,
    MIN(IF(service_name NOT IN ('ocr','ocr_conf'), ts, NULL)) next_svc_start,
    LOGICAL_OR(service_name IN ('ocr','ocr_conf') AND status) ocr_ok
  FROM t GROUP BY sid),
dev AS (
  SELECT bundle_session_id, ANY_VALUE(TO_HEX(SHA256(device_id))) d
  FROM `valify-cloud.valifyanalytics.public_sdkeventlog`
  WHERE environment='production' AND SUBSTR(created_at,1,10) BETWEEN '2026-10-25' AND '2026-12-08' GROUP BY 1),
j AS (SELECT b.*, s.* EXCEPT(sid), dev.d FROM b JOIN s USING(sid) LEFT JOIN dev USING(bundle_session_id)),
nxt AS (
  SELECT sid, LEAD(t0) OVER w nt0, LEAD(first_svc) OVER w nfirst
  FROM j WHERE d IS NOT NULL WINDOW w AS (PARTITION BY d, org ORDER BY t0)),
base AS (
  SELECT j.*, n.nt0, n.nfirst, TIMESTAMP_DIFF(n.nt0, j.ocr_end, SECOND) gap
  FROM j LEFT JOIN nxt n USING(sid)
  WHERE j.first_svc IN ('ocr','ocr_conf') AND j.next_svc_start IS NULL
    AND j.t0 BETWEEN '2026-11-02' AND '2026-12-01 23:59:59')
SELECT bundle_name, ok session_complete_success, ocr_ok, COUNT(*) sessions, COUNTIF(d IS NOT NULL) with_device,
  COUNTIF(gap < 0) gap_negative_overlap,
  COUNTIF(gap BETWEEN 0 AND 60) g_0_60s, COUNTIF(gap BETWEEN 61 AND 600) g_1_10m,
  COUNTIF(gap BETWEEN 601 AND 3600) g_10_60m, COUNTIF(gap BETWEEN 3601 AND 86400) g_1_24h,
  COUNTIF(gap BETWEEN 86401 AND 604800) g_1_7d, COUNTIF(d IS NOT NULL AND (gap IS NULL OR gap > 604800)) none_7d,
  APPROX_QUANTILES(gap,100)[OFFSET(50)] p50,
  COUNTIF(gap BETWEEN 0 AND 600 AND nfirst IN ('ocr','ocr_conf')) next10m_starts_ocr,
  COUNTIF(gap BETWEEN 0 AND 600 AND nfirst NOT IN ('ocr','ocr_conf')) next10m_starts_other
FROM base GROUP BY 1,2,3 ORDER BY 1,2,3
```
A companion run of the same CTEs gave the "continued in the same session" counts, the same-session gaps (`next_svc_start - ocr_end`) and the next-session service sets (`APPROX_TOP_COUNT`).

### Q16. T4: scan per weekly run (dry runs, 0 bytes billed)
```sql
-- 19.1 GB
SELECT t.transaction_id, t.bundle_session_id, t.organization_name, t.bundle_name, t.service_name, t.status,
  t.api_version, t.service_version, REGEXP_EXTRACT(t.error_codes, r'^"?\s*(\d{3,5})') error_code, t.time, t.last_updated,
  JSON_VALUE(t.meta_data,'$.liveness_status') liveness_status, JSON_VALUE(t.meta_data,'$.is_similar') is_similar,
  JSON_VALUE(t.ml_errors,'$.core_bridge.outcome') document_outcome, JSON_VALUE(t.ml_errors,'$.core_bridge.failure_code') document_failure_code,
  JSON_VALUE(t.meta_data,'$.is_match') is_match, JSON_VALUE(t.meta_data,'$.historical_result') historical_result,
  JSON_VALUE(t.meta_data,'$.front_url') IS NOT NULL front, JSON_VALUE(t.meta_data,'$.back_url') IS NOT NULL back,
  JSON_VALUE(t.meta_data,'$.front_data_validity') fdv, JSON_VALUE(t.meta_data,'$.back_data_validity') bdv,
  JSON_VALUE(t.meta_data,'$.expired') ex, JSON_QUERY(t.meta_data,'$.attempts') attempts,
  JSON_VALUE(t.meta_data,'$.document_type') document_type
FROM `valify-cloud.valifyanalytics.public_transaction` t
WHERE t.environment='production' AND SUBSTR(t.time,1,10) BETWEEN '2026-11-23' AND '2026-11-30';

-- 3.6 GB
SELECT session_id, bundle_session_id, bundle_name, bundle_id, organization_name, status, is_ended, is_complete, time, last_updated
FROM `valify-cloud.valifyanalytics.public_bundlesession`
WHERE environment='production' AND SUBSTR(time,1,10) BETWEEN '2026-11-23' AND '2026-11-30';

-- 7.9 GB
SELECT l.event_log_id, l.bundle_session_id, l.device_id, l.device_type, l.os_version, l.sdk_version, l.service, l.created_at,
  a.key, a.type, a.screen, a.timestamp, e.code, e.screen escreen, e.timestamp ets
FROM `valify-cloud.valifyanalytics.public_sdkeventlog` l
LEFT JOIN `valify-cloud.valifyanalytics.public_sdkeventaction` a ON a.sdk_event_log_id = CAST(l.event_log_id AS STRING)
LEFT JOIN `valify-cloud.valifyanalytics.public_sdkeventerror` e ON e.sdk_event_log_id = CAST(l.event_log_id AS STRING)
WHERE l.environment='production' AND SUBSTR(l.created_at,1,10) BETWEEN '2026-11-23' AND '2026-11-30';
```
These were dry runs only. `device_id` must be hashed before it is written to any summary table.

---

## 8. Logging gaps: what Engineering must add

From Round 1 Section 3, with Round 3 additions marked **(new)**.

| Gap | Event to add | Fields |
|---|---|---|
| Flow version, expected steps, max attempts, channel | `session_created` | `bundle_session_id`, `flow_id`, `flow_version`, `expected_services` (ordered list), `product`, `max_attempts_session`, `max_attempts_per_service` (map), `channel` (api, web_sdk, ios_sdk, android_sdk), `expires_at` |
| Session end and end reason | `session_ended` | `bundle_session_id`, `ended_at`, `end_reason` (completed, failed, expired, user_exit, max_attempts, policy_block, system_error), `last_service`, `last_error_code`, **(new)** `status_reason` (why the session was marked failed when the last call succeeded) |
| Resumes | `session_paused`, `session_resumed` | `bundle_session_id`, `paused_at`, `resumed_at`, `resume_path`, `resume_count`, `error_code` (8011, 8014) |
| Attempt number and limit | add to each transaction | `attempt_number`, `attempts_allowed`, `side` (front, back, none) |
| Skipped services | `service_skipped` | `bundle_session_id`, `service_name`, `reason`, `code` (8018) |
| Rejected requests (5002, 8009, 5000 to 5010) | a transaction row or a `request_rejected` event | `bundle_session_id`, `service_name`, `code`, `timestamp` |
| Capture quality | add to each OCR and liveness attempt | `quality_flags` (blur, glare, too_dark, face_not_found, multiple_faces, wrong_document, partial_document), `detected_document_type` |
| **(new)** Empty liveness calls | add to the API v2 liveness response that has no verdict | an error code or `result_reason` on every `status = false` call |
| **(new)** Linked sessions | `session_created` | `previous_bundle_session_id` when a journey continues in a new session (Client H pattern in T1) |
| SDK exit reason | add to `valify_ErrorExitSDK` and `valify_ForceExitSDK` | `exit_reason`, `error_code` |
| Context | `public_sdkeventlog` | `host_app_version`, `network_type`, `country_code` (coarse, server-side), `timezone` on Android |
| Web SDK | web SDK telemetry with the same event names | as above |
| Returning users | `session_created` | `client_user_reference` (client supplied), `national_id_hash` (salted hash; needs privacy and legal approval) |

---

## 9. Still open

| # | Question | Why it is open | Who can answer |
|---|---|---|---|
| 1 | What does `historical_result` mean on the identity inquiry? It is true in all 19,095 of Client D's failed sessions ending on that call and in none of its 71,939 successful ones | No documentation found; meaning not inferable from data alone | Core Engineering |
| 2 | Why are 11,188 sessions marked failed when the last call succeeded and no field shows a negative decision (T3)? | No field explains them | Core Engineering |
| 3 | Is a "Prefix" list (Client H and Client J `ocr`, Client J `liveness_detection`, Client K `ocr`) a product or an early stop? | Same service list either way | Product, with each client's integration notes |
| 4 | What creates the 121,196 empty liveness calls (D4)? | No code, no verdict, 0 to 1 s | Core Engineering |
| 5 | What creates Client A's 385,393 no-call sessions (D5)? | No SDK, no evidence | Client A or Engineering |
| 6 | The 30-second pattern before liveness `ErrorExitSDK` on Android (D7) | Not understood; no exit reason logged | SDK team |
| 7 | OCR-only sessions without SDK logs (Client G 65.4%, Client H 44.2%) cannot be followed | No cross-session key outside the SDK | Needs `previous_bundle_session_id` or a client reference (Section 8) |
| 8 | Write access for the weekly summary tables (T4) | Project has no service account with write access | IT / data owner |
| 9 | Is `last_updated` the call end? (KB OQ #23) | Durations depend on it | Core Engineering |
