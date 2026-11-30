# Error Code Fault Mapping: What Is Missing

> **Replaced (2026-11-30)** by `docs/error-codes.md`. The mapping the Failures page uses is `config/error-categories.ts`. This file is kept for history; do not update it.

> **Purpose:** the Service Performance "Cause" column (now "Coming soon") will split failures into "our fault" and "not our fault". That needs an owner for every error code. This file lists what is confirmed and what is still missing.
>
> **Status (2026-11-29):** only 5015 is confirmed. Fill in the "Missing" sections, then the Cause column can be built.

## Confirmed

| Code | Fault owner | Source |
|---|---|---|
| 5015 | Valify system ("requires the tech team's input") | Azure DevOps wiki, Generic Core Error Codes (`docs/azure-wiki-error-codes.md`) |
| 5000, 5002, 5003, 5010, uncoded 403 / 400 | Defined in the wiki, but **never appear** in `public_transaction` (0 rows, 90 days, both environments). Not needed for the Cause column unless they start being logged | Azure DevOps wiki + BigQuery |

## Missing: codes seen in production with no official definition

Counts are failed production calls, 2026-11-01 to 2026-11-28 (BigQuery). The "Draft owner" column is a guess from the error message only. **It is not confirmed and must not be used until someone signs off.**

| Code | English message (start) | Failed calls | Services | Draft owner (unconfirmed) | Needed from you |
|---|---|---|---|---|---|
| 4201 | Incorrect document type | 44,865 | ocr, document_verification, ocr_conf, passport_ocr | End user | Owner. Note KB Open Question #7: only 42% of 4201 cases were a wrong document in a manual review |
| 4204 | Error validating extracted document details | 4,239 | document_verification, ocr, ocr_conf | End user | Owner |
| 4205 | No face detected | 4,009 | facial_recognition, ocr, ocr_conf, biometrics, liveness_detection | End user | Owner |
| 4001 | An error occurred... contact techsupport | 3,079 | ocr, ocr_conf, passport_ocr | Valify system | Same meaning as 5015? |
| 4004 | Text fields are not clear | 2,003 | ocr, ocr_conf, document_verification | End user | Owner |
| 4301 | Please make sure the document is still valid | 251 | ocr, ocr_conf | Business outcome | Owner |
| 5007 | Two different national IDs used | 544 | ocr, ocr_conf | End user | Owner |
| 5008 | Incorrect image format (base64 only) | 1 | ocr | Client integration | Owner |
| 5009 | An error occurred... contact techsupport | 137 | passport_ocr, ocr_conf | Valify system | Same meaning as 5015? |
| 5019 | No image found for this transaction | 1,056 | facial_recognition, biometrics | Client integration | Owner |
| 5032 | Person records not found | 88 | root_of_trust_iscore_person_inquiry | Business outcome | Owner |
| 5033 | Person has not issued an ID document | 3 | root_of_trust_iscore_person_inquiry | Business outcome | Owner |
| 5034 | Person is deceased | 58 | root_of_trust_iscore_person_inquiry | Business outcome | Owner |
| 5035 | Person's information is inaccessible | 25 | root_of_trust_iscore_person_inquiry | Upstream provider | Owner |
| 5036 | Person has been sanctioned | 48 | root_of_trust_iscore_person_inquiry | Business outcome | Owner |
| 5043 | Maximum image size exceeded | 6 | facial_recognition | Client integration | Owner |
| 5044 | Maximum image resolution exceeded | 5 | facial_recognition | Client integration | Owner |
| 5045 | National ID number is incorrect | 1,456 | root_of_trust_iscore_person_inquiry | End user | Owner |
| 5057 | Please wait at least one minute before requesting another OTP | 4,888 | otp, email_otp | Rate limit (by design) | Owner |
| 5071 | Too many failed attempts | 338 | otp, email_otp | Rate limit (by design) | Owner |

## Missing: decisions

1. **Fault buckets.** Which buckets should the Cause column show? The draft uses: Valify system, upstream provider, client integration, end user, business outcome, rate limit. A simpler split is "Our system" vs "Not our system".
2. **5015 on services that call a third party.** On `root_of_trust_iscore_person_inquiry`, is 5015 a Valify failure or an iScore failure? Same question for `ntra_validation`, `cso_validation`, `sanction_shield`, `otp` (SMS provider), `email_otp`.
3. **Failures with no error code.** 124,305 production failures in November had `error_codes = '{}'`. Most are `liveness_detection` (a liveness verdict, not an error), then `cso_validation`, `facial_recognition`, `ntra_validation`, `biometrics`. How should these show: "No reason recorded", or per service rules?
4. **Source of truth.** Is there an engineering list of service-specific codes (beyond the generic wiki page) that should be linked here?

## Where this plugs in

- Error codes are extracted with `REGEXP_EXTRACT(error_codes, r'(\d{4}) - ')` (the value is quoted text, not JSON; see `docs/bigquery-kb.md` Section 10).
- Reading `error_codes` adds scan cost but not `meta_data` (about 16 GB), so the Cause column can run on the same schedule.
