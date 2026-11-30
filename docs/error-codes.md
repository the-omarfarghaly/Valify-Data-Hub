# Valify Error Codes — Guide

> **Source:** BigQuery `public_transaction`, production, profiled 2026-11-30 (all time, plus a current window from 2026-09-01 to 2026-11-30). Also uses the Core team's "Generic Core Error Codes" page (Django application) and the existing service files.
> **Status:** The facts about codes, volumes and formats come from the data. The **category model in Section 4 is a proposal**: it is not yet signed off and is not a metric definition.
> **Related:** `KNOWLEDGE_BASE.md` (Section 1 gotchas, Section 7 Open Questions), `services/ocr.md` (message variants), `services/document_verification.md` (`failure_code` mapping), `services/liveness_detection.md`.

---

## 1. Where error information lives

A failed transaction can explain itself in three places. Read them in this order:

| Layer | Field | What it holds | Coverage |
|---|---|---|---|
| 1. Public error code | `error_codes` | The code and message the **client received**, as one string: `"4201 - Incorrect document type..."` | Most failures, but not all (see Section 5) |
| 2. Internal ML/provider error | `ml_errors` | A JSON array or object from the ML model or the third-party provider, with its own code numbers (801, 803, 804, 816, 703, 7000) or a provider payload (iScore SOAP) | Only some services (Section 3) |
| 3. Service-specific reason | `meta_data` / `ml_errors.core_bridge` | Examples: `core_bridge.failure_code` (document_verification) and `liveness_status` (liveness) | Per service; see the service files |

`status` is the API outcome. Almost every row that has an error code also has `status = false` (exceptions are listed in Section 6). The reverse is not true: many `status = false` rows have **no** code.

---

## 2. Format of `error_codes`

- **Empty state is `{}`**, never NULL (28.38M of 30.2M production rows).
- **Non-empty state is a JSON-quoted string**, `"<code> - <message>"` (1.82M rows). It is not a JSON object, so `JSON_EXTRACT` will not work on it.
- **One code per row.** No row since 2026-09-01 has two codes.
- **The same code has several message strings.** There are up to 5 variants per code: English and Arabic (stored as `\u` escapes), plus wording changes over time. **Group by the leading digits, never by the whole string.**
- **Legacy format (2019-12-10 to 2020-06-08):** `"ValificationErrorCodes.<NAME>"`, with no number. These rows are history only; the numeric format replaced it on 2020-06-08.
- **4 junk rows** hold `"{\"\":\"\"}"` (otp, email_otp and liveness; 2025-2026). They have `status = true`. Ignore them.

**Extraction pattern:**

```sql
COALESCE(
  REGEXP_EXTRACT(error_codes, r'^"?\s*(\d{3,5})'),            -- numeric code
  REGEXP_EXTRACT(error_codes, r'^"?\s*(ValificationErrorCodes\.[A-Z_0-9]+)')  -- legacy
) AS error_code
```

---

## 3. Every code that appears (production, all time)

Columns: **All-time** = rows ever; **Since Sep** = 2026-09-01 to 2026-11-30; **Last seen** = latest day in the data. "Doc" means the code is in the Core team's generic-codes page.

### 3.1 Image and document capture (40xx)

| Code | Meaning (from the message) | All-time | Since Sep | Services | Last seen | Note |
|---|---|---|---|---|---|---|
| 4001 | "An error occurred... contact techsupport" (generic detection or system error) | 43,461 | 6,048 | ocr, ocr_conf, passport_ocr, transliteration, egy_nid_transliteration, facial_recognition, liveness | 2026-11-29 | **Same message as 5015.** In `ml_errors` it maps to 7000 "General service error" / 703 "Stack key error", meaning a Valify-side fault, not the user's |
| 4002 | Text detection error, recapture image | 29,272 | 0 | ocr, ocr_conf | 2021-11-03 | Retired |
| 4004 | Text fields not clear (glare, shadow, focus) | 372,313 | 11,039 | ocr, ocr_conf, passport_ocr, document_verification, tax_id | live | User image quality |
| 4006 | Face not clear (on document) | 184 | 0 | ocr_conf | 2021-08-31 | Retired |
| 4007 | Face not clear | 3,324 | 0 | facial_recognition | 2021-08-30 | Retired |

### 3.2 Content checks: document type, extraction, face (42xx)

| Code | Meaning | All-time | Since Sep | Services | Last seen | Note |
|---|---|---|---|---|---|---|
| 4201 | Incorrect or unsupported document type | 865,115 | 153,888 | ocr, ocr_conf, passport_ocr, egy_passport_ocr, document_verification, facial_recognition, egy_nid_watermark, tax_id | live | **The largest code, and over-broad.** Amazon annotation: only 42.1% are a real wrong document (KB OQ #7). In passport_ocr, 4201 is really ML 804 "No valid MRZ found" or 801 (see 3.7) |
| 4202 | Recapture, info not clear or displayed correctly | 4 | 0 | car license OCR | 2026-06-18 | Negligible |
| 4203 | Could not detect if this is a real document | 2 | 0 | ocr, kyc | 2020-06-16 | **The data confirms this meaning.** The old `services/ocr.md` table ("LINES_CHECK, image not clear") is wrong |
| 4204 | Error validating or extracting document details (DOB, age, governorate, police station) | 256,586 | 7,369 | ocr, ocr_conf, document_verification, egp_license_ocr | live | Extraction or validation failure. Usually image quality, sometimes the model |
| 4205 | No face detected | 51,351 | 8,610 | ocr, ocr_conf, facial_recognition, liveness, biometrics | live | ML 803 "No face detected in image N". **80 rows are `status = true`** (mostly liveness, Raya) |
| 4206 | Multiple faces detected | 10,797 | 0 | facial_recognition, liveness | 2026-06-16 | Stopped in June 2026 (14 rows `status = true`) |

### 3.3 Document validity (43xx, 47xx)

| Code | Meaning | All-time | Since Sep | Services | Last seen | Note |
|---|---|---|---|---|---|---|
| 4301 | Document expired or not valid | 46,403 | 527 | ocr, ocr_conf | 2026-11-29 | A real decline, not a fault. In ocr_conf v2/v3/v6, expiry is a soft flag with no code (see `services/ocr_conf.md`) |
| 4715 | Maximum image resolution exceeded | 3 | 0 | ocr_conf | 2024-03-21 | Duplicate of 5044 |

### 3.4 Platform, request and business rules (50xx)

| Code | Meaning | All-time | Since Sep | Services | Last seen | Note |
|---|---|---|---|---|---|---|
| 5000 | Invalid bundle key (Doc) | 0 | 0 | — | never | Never logged |
| 5002 | Exceeded trials per session (Doc) | 0 | 0 | — | never | Never logged |
| 5003 | Not registered to this service (Doc) | 4 | 0 | root_of_trust_outsource | 2025-03-25 | Almost never logged |
| 5010 | Bundle disabled (Doc) | 0 | 0 | — | never | Never logged |
| 5007 | Front and back are different national IDs | 8,891 | 680 | ocr, ocr_conf | live | The user submitted two different cards |
| 5008 | Image not base64 | 5,298 | 26 | ocr, ocr_conf, passport_ocr, facial_recognition, tax_id | 2026-11-11 | Client integration (or an empty image, per the Amazon annotation) |
| 5009 | General error or unclear document | 1,381 | 395 | passport_ocr, ocr, ocr_conf, license OCRs, kyc | live | Ambiguous: its message is the generic techsupport text. Since Sep it is mostly Nawy passport |
| **5015** | **contact_server_admin (Doc): a general exception that needs the tech team** | 30,756 | 21,111 | **15 services** | live | **A catch-all.** It covers Valify infrastructure, third-party provider failures and cancelled requests. Split it using layer 2/3 (Section 4.2) |
| 5018 | Transaction not found (wrong transaction ID or token) | 4,905 | 4 | facial_recognition | 2026-10-29 | Client integration |
| 5019 | No image found for this transaction | 2,272 | 1,306 | facial_recognition, biometrics | live | Client calls face match before an image exists for that transaction. Amazon is the top org |
| 5031 | Document data is not valid | 11 | 0 | iScore inquiry | 2025-10-30 | |
| 5032 | Person records not found | 1,380 | 233 | iScore inquiry | live | Registry result (Uber) |
| 5033 | Person has not issued an ID document | 13 | 9 | iScore inquiry | live | Registry result |
| 5034 | Person is deceased | 986 | 179 | iScore inquiry | live | Registry result |
| 5035 | Person's information is inaccessible | 631 | 149 | iScore inquiry | live | Registry result |
| 5036 | Person has been sanctioned | 269 | 82 | iScore inquiry | live | Registry result |
| 5039 | Your quota has expired | 1 | 0 | root_of_trust_outsource | 2026-07-29 | Account or contract |
| 5045 | National ID number is incorrect | 19,429 | 3,917 | iScore / outsource inquiry | live | Input data (Uber) |
| 5043 | Maximum image size exceeded | 30,800 | 90 | ocr, ocr_conf, passport_ocr, facial_recognition | 2026-11-26 | Client integration |
| 5044 | Maximum image resolution exceeded | 5,026 | 19 | same | 2026-11-26 | Client integration |
| 5057 | Wait one minute before requesting another OTP | 10,943 | 10,145 | otp, email_otp | live | Rate limit; the client or user re-requests too fast (menthum is the top org) |
| 5071 | Too many failed attempts, locked out until `{lockout_expires_at}` | 367 | 356 | otp, email_otp | live | **The placeholder is not filled in** in the stored message |
| 5075 | `{provider}` provider requires: `{missing}` | 1 | 1 | otp | 2026-10-13 | Placeholder not filled in; test org |

Codes in the Core reference or older docs that the data does not show: 5029 (session expired), 5042 (document not physical).

### 3.5 Third-party provider outage (60xx)

| Code | Meaning | All-time | Since Sep | Services | Window |
|---|---|---|---|---|---|
| 6000 | Service provider is currently down | 298 | 298 | ntra_validation | 2026-10-21 → 10-25 |
| 6001 | NTRA is currently down | 4,158 | 4,158 | ntra_validation | 2026-10-21 → 10-25 |

Both codes appear only in one five-day window: **an NTRA outage incident (2026-10-21 to 10-25)**, which affected 7 orgs, with axalife the largest.

### 3.6 Legacy codes (`ValificationErrorCodes.*`, 2019-12 → 2020-06-08)

OCR_EXCEPTION 4,040 · OCR_EMPTY 3,489 · NO_FACES 1,165 · TEXT_DETECTION_EXCEPTION 831 · FRONT_BACK_NID_MISMATCH 579 · MULTIPLE_FACES 435 · BASE64_ENCODE 216 · YOLO 157 · UNSUPPORTED_DOCUMENT 147 · LINES_CHECK 81 · UNCLEAR_FACE 69 · CONTACT_SERVER_ADMIN 53 · BROKEN_DOC 21 · DOCUMENT_EXPIRED 4 · FACE_SPOOF_EXCEPTION 5.
They are historical only. Their names map to the numeric codes; for example, `UNSUPPORTED_DOCUMENT` becomes 4201 and `LINES_CHECK` becomes 4203. Exclude them (`time >= '2020-06-08'`) from any trend that compares codes.

### 3.7 Internal codes inside `ml_errors` (since 2026-09-01)

| ML code | Name | Services | Public code it surfaces as |
|---|---|---|---|
| 803 | No face detected in image N | facial_recognition (5,569), liveness, biometrics | 4205 |
| 804 | No valid MRZ found in document (+ `structure_fault`: missing / country / sex / date / length / type, and `validity` vs `threshold` 40) | passport_ocr | **4201** |
| 801 | Name holds a short token ("E", "EG", "IL", "ZZ"…), possibly an unrecognised country or document code | passport_ocr | **4201** |
| 816 | MRZ failed its own check digits (`failed_checks`) | passport_ocr | 4001 |
| 703 | Stack key error: 'type' | passport_ocr | 4001 |
| 7000 | General service error (Python exception text, e.g. "no such name", "Expecting value", **"No space left on device"** on 2026-11-29) | transliteration, egy_nid_transliteration, passport_ocr | 4001 |
| — | `{"error": "IScore Interface Error", ... "Status code: 500", "iscore_error": <SOAP>}` | iScore inquiry (1,258) | 5015 |
| — | `core_bridge` object (decision record, not an error; present on 100% of rows) | document_verification | 4201 / 4204 / 4004 / 5015 via `failure_code` |

What this shows: in passport_ocr, **4201 means "no readable MRZ"**, not "wrong document". **4001 hides Valify bugs and infrastructure incidents.** The "No space left on device" rows on 2026-11-29 point to a disk-full event on the transliteration inference host.

---

## 4. How to categorise errors (proposed model)

### 4.1 Category by "who can fix it"

This is the view management needs: **whose problem is it?**

| Category | Plain-English label | Codes | Since Sep (rows) |
|---|---|---|---|
| **A. User capture / input** | "Customer submitted a poor or wrong image" | 4004, 4204, 4205, 4206, 4002, 4006, 4007, 4202, 4203, 5007, **4201\*** | ≈ 181,500 |
| **B. Legitimate decline** | "Document or person not eligible" (correct behaviour, not a fault) | 4301, 5031–5036, 5045 | ≈ 5,100 |
| **C. Client integration / usage** | "Client sent the request incorrectly" | 5008, 5018, 5019, 5043, 5044, 4715, 5057, 5071, 5075, 5000, 5002, 5003, 5010, 5039 | ≈ 11,950 |
| **D. Valify platform** | "Our system failed" | 4001, 5009, 5015 (default), ML 7000 / 703 | ≈ 27,550 (split pending) |
| **E. Third-party provider** | "Government or partner system down" | 6000, 6001, 5015 + iScore `ml_errors` | ≈ 4,456 + part of 5015 |
| **F. Silent failure** | "Failed with no reason recorded" | `status = false` and `error_codes = '{}'` | **191,504** |
| — Legacy | — | `ValificationErrorCodes.*` | 0 |

\* **4201 needs a flag in every report.** It is labelled "wrong document", but annotation shows only ~42% of 4201 cases are a wrong document; the rest are quality or empty-input failures (KB OQ #7), and in passport_ocr it means "MRZ unreadable". Report it as "Document not recognised", not "Wrong document".

### 4.2 Splitting 5015 (the catch-all)

5015 had 21,111 rows since Sep, across 15 services. Do not report it as one bucket:

| Service | 5015 rows (since Sep) | Real reason, where it can be found |
|---|---|---|
| document_verification | 9,269 | `ml_errors.$.core_bridge.failure_code`: REQUEST_CANCELLED, OCR_ENGINE_UNAVAILABLE, IMAGE_STORAGE_UNAVAILABLE, OCR_ENGINE_FAILED |
| otp | 4,300 | Not recorded (to investigate: SMS provider?) |
| root_of_trust_iscore_person_inquiry | 4,273 | 1,258 have an `IScore Interface Error` (provider: category E); the rest have no reason |
| ocr | 1,935 | Not recorded |
| egy_nid_transliteration | 583 | Not recorded |
| facial_recognition | 291 | Not recorded |
| ocr_conf | 257 | Not recorded |
| email_otp | 185 | Not recorded |
| others | < 20 each | — |

Rule: 5015 → **E** if `ml_errors` names a provider (iScore) or `failure_code` is a provider or engine outage, and → **D** otherwise.

### 4.3 Classification SQL (reusable)

```sql
WITH t AS (
  SELECT service_name, organization_name, status, error_codes, ml_errors,
    REGEXP_EXTRACT(error_codes, r'^"?\s*(\d{3,5})') AS error_code
  FROM `valify-cloud.valifyanalytics.public_transaction`
  WHERE environment = 'production'
    AND SUBSTR(time, 1, 10) >= FORMAT_DATE('%F', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
    AND status = false
)
SELECT *,
  CASE
    WHEN error_codes = '{}' THEN 'F. Silent failure'
    WHEN error_code IN ('6000','6001')
      OR (error_code = '5015' AND ml_errors LIKE '%IScore Interface Error%') THEN 'E. Third-party provider'
    WHEN error_code IN ('4001','5009','5015') THEN 'D. Valify platform'
    WHEN error_code IN ('5008','5018','5019','5043','5044','4715','5057','5071','5075',
                        '5000','5002','5003','5010','5039') THEN 'C. Client integration'
    WHEN error_code IN ('4301','5031','5032','5033','5034','5035','5036','5045') THEN 'B. Legitimate decline'
    WHEN error_code IN ('4201','4202','4203','4204','4205','4206','4002','4004','4006','4007','5007') THEN 'A. User capture / input'
    WHEN error_code IS NULL THEN 'Legacy / unparsed'
    ELSE 'Unmapped (new code: add to ERROR_CODES.md)'
  END AS error_category
FROM t
```

For document_verification, override with `JSON_EXTRACT_SCALAR(ml_errors,'$.core_bridge.failure_code')` (see `services/document_verification.md`).

---

## 5. Silent failures: the biggest blind spot

Since 2026-09-01: **422,130 failed transactions, of which 191,504 (45.4%) have no error code.** Excluding liveness: 11,772 of 242,396 (4.9%).

| Service | Failed | No code | % silent | Where the reason is instead |
|---|---|---|---|---|
| liveness_detection | 179,734 | 179,732 | ~100% | `meta_data.liveness_status`, `performed_instructions` (see `services/liveness_detection.md`; v2 / service_version 3 calls fail with no payload, KB OQ #14/#17) |
| cso_validation | 5,244 | 5,244 | 100% | Not profiled yet |
| ocr | 150,366 | 2,753 | 1.8% | Human-corrected sessions (per `services/ocr.md`) |
| document_verification | 42,508 | 1,945 | 4.6% | `core_bridge` outcome (FAILED or PENDING) |
| facial_recognition | 8,317 | 1,134 | 13.6% | `meta_data.is_similar` (no match is a result, not an error). Unverified |
| biometrics | 348 | 333 | 96% | `meta_data` liveness and match fields |
| ntra_validation | 4,720 | 264 | 5.6% | Not profiled |
| others | — | < 40 each | — | — |

**Rule:** an error-code breakdown alone **never** explains liveness, cso_validation or biometrics failures. Use their service-specific verdict fields instead.

---

## 6. Gotchas checklist

1. **Group by the leading digits**, not by message (bilingual; up to 5 variants).
2. **`error_codes` is a quoted string**, not JSON. Use regex.
3. **A code does not guarantee `status = false`.** 97 rows with a code are `status = true` (4205: 80, 4206: 14, 5015: 2, 4201: 1), plus 4 junk rows.
4. **No code does not mean success.** See Section 5.
5. **4201 is over-broad**, so do not call it "wrong document".
6. **4001, 5009 and 5015 share the same "contact techsupport" message.** Separate them by code, never by text.
7. **5015 is a catch-all**: split it per Section 4.2.
8. **`ml_errors` is not always an error** (document_verification `core_bridge` is on every row).
9. **Generic Core codes 5000, 5002 and 5010 never appear, and 5003 appears 4 times.** These are auth and bundle checks (invalid key, disabled bundle, exceeded trials, unregistered service). Inference, not confirmed: requests rejected at that gate are **not written to `public_transaction`**, so BigQuery cannot measure them. The 403 "Invalid access token" and 400 "contact server admin" (no Valify code) cases are absent for the same reason.
10. **Message placeholders are not filled in** (5071 `{lockout_expires_at}`, 5075 `{provider}`): the client sees broken text.
11. **Retired codes:** 4002, 4006, 4007 (2021), 4206 (June 2026). Drops in these are not improvements.
12. **Incident signatures:** 6000/6001 (NTRA, 2026-10-21 to 25); ML 7000 "No space left on device" (2026-11-29, transliteration). A sudden spike in one code at many orgs on the same day points to an incident, not to user behaviour.

---

## 7. How to investigate a code

1. Volume and trend: daily count by `error_code` and `service_name` (production, last 30 days vs the previous 30).
2. Concentration: `COUNT(DISTINCT organization_name)` and the top org. One org usually means an integration problem; many orgs on the same day means an incident.
3. Read layer 2: sample `ml_errors` and `meta_data` for 10 rows of that code.
4. Session view: did the user retry and succeed? Join on `bundle_session_id`. A code followed by success on retry is friction; a final failure is loss.
5. Place the code in a Section 4 category. If it is unmapped, add it here.

---

## 8. Open items (also in KB Section 7)

- Sign-off on the Section 4 category model before it is used in dashboards.
- Confirm with Core whether 5000/5002/5003/5010/403 rejections are logged anywhere (they are not in `public_transaction`).
- Reasons behind 5015 in otp (4,300), ocr (1,935) and iScore (3,015 without a provider payload).
- cso_validation failures (5,244) carry no code: what decides them?
- Meaning of ML code 801 (short token in `name`).
- 5071/5075 unfilled message placeholders: a bug report for Core.
- Disk-full ML 7000 errors on 2026-11-29: check whether DevOps has seen them.
