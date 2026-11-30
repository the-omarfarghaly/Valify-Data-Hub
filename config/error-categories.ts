/**
 * Error categories for the Failures page.
 *
 * This file is the ONLY place that maps an error code to a reason, a category and
 * "who can fix it". Data functions return raw keys (code, document_verification
 * failure_code, provider flag); classification happens here, in `classifyFailure`.
 *
 * Status: PROPOSED. The category model comes from docs/error-codes.md Section 4 and is
 * not signed off. The page labels it "Proposed categories". After sign-off, only this
 * file should change.
 *
 * Source rule (project owner, 2026-11-30): BigQuery is the only source of facts for this
 * page. Every reason below is written from the English message stored in
 * public_transaction.error_codes (checked 2026-11-30, production and stage, 2020-06-08 to
 * 2026-11-30). Codes not seen in BigQuery are not listed; if one appears it shows as
 * "Unmapped", never hidden.
 */

export type CategoryId =
  | "user_input"
  | "decline"
  | "client_integration"
  | "valify_platform"
  | "provider"
  | "no_code"
  | "owner_not_confirmed"
  | "unmapped";

export interface Category {
  id: CategoryId;
  /** Short letter used in the docs (A to F). Empty for the two extra groups. */
  letter: string;
  label: string;
  whoCanFix: string;
  /** One-line definition shown next to the category. */
  definition: string;
}

/** Display order is the order of this array. */
export const CATEGORIES: readonly Category[] = [
  {
    id: "user_input",
    letter: "A",
    label: "User capture or input",
    whoCanFix: "End user, by sending a clearer image or the correct document",
    definition: "The image or input from the end user could not be read or did not match what the service expects.",
  },
  {
    id: "decline",
    letter: "B",
    label: "Legitimate decline",
    whoCanFix: "No fix needed: the result is correct",
    definition: "The service worked and returned a negative result, such as an expired document or a registry result.",
  },
  {
    id: "client_integration",
    letter: "C",
    label: "Client integration",
    whoCanFix: "Client, by changing how they call the API",
    definition: "The client sent the request in a way the API does not accept, or sent requests too often.",
  },
  {
    id: "valify_platform",
    letter: "D",
    label: "Valify platform",
    whoCanFix: "Valify engineering",
    definition: "A general error where ml_errors records an internal code error, the catch-all exception or an inference server error (ML 700, 703, 706, 7000, 90x).",
  },
  {
    id: "provider",
    letter: "E",
    label: "Third-party provider",
    whoCanFix: "Third-party provider (contact through Valify engineering)",
    definition: "The record names a government or partner system as unavailable or returning an error.",
  },
  {
    id: "no_code",
    letter: "F",
    label: "Failed with no error code",
    whoCanFix: "Not known: no reason is recorded",
    definition: "The transaction failed (status = false) and error_codes is empty ({}).",
  },
  {
    id: "owner_not_confirmed",
    letter: "",
    label: "Owner not confirmed",
    whoCanFix: "Not confirmed: waiting for engineering",
    definition: "The record gives a reason, but BigQuery does not show whether Valify or a third party owns it.",
  },
  {
    id: "unmapped",
    letter: "",
    label: "Unmapped",
    whoCanFix: "Not assigned yet",
    definition: "A code with no category in this file yet. Add it to config/error-categories.ts.",
  },
] as const;

export const CATEGORY_BY_ID: Record<CategoryId, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, Category>;

export interface CodeEntry {
  /** Plain reason, written from the stored English message. */
  reason: string;
  category: CategoryId;
  /** Optional note shown in the detail panel. Facts in it must come from BigQuery. */
  note?: string;
}

/**
 * Public error codes (leading digits of error_codes). Grouped by range.
 * Codes with no category in docs/error-codes.md Section 4.1 are "unmapped" on purpose.
 */
export const ERROR_CODES: Record<string, CodeEntry> = {
  // 40xx: image and document capture
  "4001": {
    reason: "General error, the message asks the user to contact tech support",
    category: "owner_not_confirmed",
    note: "Same English message as 5015 and 5009. Tell them apart by code, not by message.",
  },
  "4002": { reason: "Text on the document could not be detected, recapture the image", category: "user_input" },
  "4003": { reason: "Recapture the image so all National ID information is clear", category: "unmapped" },
  "4004": { reason: "Text fields are not clear (glare, shadow or focus)", category: "user_input" },
  "4006": { reason: "Face on the document is not clear", category: "user_input" },
  "4007": { reason: "Face is not clear", category: "user_input" },
  "4008": { reason: "Text sent for transliteration is not valid", category: "unmapped" },

  // 42xx: content checks
  "4201": {
    reason: "Incorrect or unsupported document type",
    category: "user_input",
    // The passport_ocr note is built from live data: see ML_DETAIL_NOTES and getCodeDetail.
  },
  "4202": { reason: "Recapture the image, information is not clear or not displayed correctly", category: "user_input" },
  "4203": { reason: "Recapture the image so all information on the document is clear", category: "user_input" },
  "4204": { reason: "Extracted document details could not be validated", category: "user_input" },
  "4205": { reason: "No face detected in the image", category: "user_input" },
  "4206": { reason: "More than one face detected in the image", category: "user_input" },
  "4207": { reason: "Make sure there is a clear face in the image", category: "unmapped" },

  // 43xx, 47xx: document validity and limits
  "4301": { reason: "Document is expired or not valid", category: "decline" },
  "4714": { reason: "Maximum image size exceeded", category: "unmapped" },
  "4715": { reason: "Maximum image resolution exceeded", category: "client_integration" },

  // 50xx: platform, request and business rules
  "5000": { reason: "Incorrect bundle key", category: "client_integration" },
  "5003": { reason: "Client is not registered to this service", category: "client_integration" },
  "5007": { reason: "Front and back images are from two different national IDs", category: "user_input" },
  "5008": { reason: "Image is not in base64 format", category: "client_integration" },
  "5009": {
    reason: "General error, the message asks the user to contact tech support",
    category: "owner_not_confirmed",
    note: "Same English message as 4001 and 5015. Tell them apart by code, not by message.",
  },
  "5015": {
    reason: "General error, the message asks the user to contact tech support",
    category: "owner_not_confirmed",
    note:
      "This code covers several causes. Rows are split by what ml_errors records: an iScore interface error " +
      "counts as Third-party provider, a document_verification failure_code gives the reason, an internal " +
      "service error counts as Valify platform, and the rest are Owner not confirmed.",
  },
  "5018": { reason: "Transaction not found (wrong transaction ID or token)", category: "client_integration" },
  "5019": { reason: "No image found for this transaction", category: "client_integration" },
  "5031": { reason: "Document data is not valid (registry result)", category: "decline" },
  "5032": { reason: "Person records not found (registry result)", category: "decline" },
  "5033": { reason: "Person has not issued an ID document (registry result)", category: "decline" },
  "5034": { reason: "Person is deceased (registry result)", category: "decline" },
  "5035": { reason: "Person's information is not accessible (registry result)", category: "decline" },
  "5036": { reason: "Person has been sanctioned (registry result)", category: "decline" },
  "5038": { reason: "Referenced transaction is not valid", category: "unmapped" },
  "5039": { reason: "Client quota has expired", category: "client_integration" },
  "5042": { reason: "Document provided is not a physical document", category: "unmapped" },
  "5043": { reason: "Maximum image size exceeded", category: "client_integration" },
  "5044": { reason: "Maximum image resolution exceeded", category: "client_integration" },
  "5045": { reason: "National ID number is incorrect", category: "decline" },
  "5053": { reason: "Unsupported file type", category: "unmapped" },
  "5057": { reason: "OTP requested again within one minute", category: "client_integration" },
  "5071": {
    reason: "Too many failed OTP attempts, user is locked out for a time",
    category: "client_integration",
    note: "The stored message still contains the placeholder {lockout_expires_at}, so the end time is not filled in.",
  },
  "5075": {
    reason: "OTP provider requires more fields",
    category: "client_integration",
    note: "The stored message still contains the placeholders {provider} and {missing}.",
  },

  // 60xx: third-party provider outage
  "6000": { reason: "Service provider is down", category: "provider" },
  "6001": { reason: "NTRA is down", category: "provider" },

  // 1xxx: test value
  "1001": { reason: "Error entered by hand for testing (stage only)", category: "unmapped" },
};

/**
 * document_verification: ml_errors.$.core_bridge.failure_code overrides the public code.
 * The public code each failure_code appears with was checked on every row that has both
 * (BigQuery, all time, both environments, 2026-11-30): each failure_code maps to one code.
 * Rows with a failure_code but no public code are classified by this table too (430 rows in
 * production, 2026-09-07 to 2026-09-11, before codes were stored for this service).
 * When the category matches the public code's category, the row is counted under that code.
 * One line per reason, so a confirmed owner changes one line.
 */
export const DOCUMENT_VERIFICATION_FAILURE_CODES: Record<string, { publicCode: string; reason: string; category: CategoryId }> = {
  UNSUPPORTED_DOCUMENT: { publicCode: "4201", reason: "Document type not supported", category: "user_input" },
  UNREADABLE_DOCUMENT: { publicCode: "4204", reason: "Document could not be read", category: "user_input" },
  OCR_ENGINE_FAILED: { publicCode: "4004", reason: "Text extraction failed", category: "user_input" },
  OCR_ENGINE_UNAVAILABLE: { publicCode: "5015", reason: "Text extraction engine was unavailable", category: "owner_not_confirmed" },
  IMAGE_STORAGE_UNAVAILABLE: { publicCode: "5015", reason: "Image storage was unavailable", category: "owner_not_confirmed" },
  REQUEST_CANCELLED: { publicCode: "5015", reason: "Request was cancelled", category: "owner_not_confirmed" },
};

export const DOCUMENT_VERIFICATION_SERVICE = "document_verification";

/**
 * 5015 on these services counts as Third-party provider when ml_errors names the provider.
 * The SQL must return only a true/false flag for this match, never the ml_errors text:
 * iScore payloads contain national ID numbers.
 */
export const PROVIDER_ERROR_MARKERS: Record<string, { service: string; sqlLike: string; provider: string }> = {
  iscore: {
    service: "root_of_trust_iscore_person_inquiry",
    sqlLike: "%IScore Interface Error%",
    provider: "iScore",
  },
};

/**
 * General-error codes (4001, 5009, 5015) are split by the ML code stored in ml_errors
 * (project owner, 2026-11-30). ML code names are in docs/bigquery-kb.md, "ML internal error codes".
 * - Valify platform: 700, 703, 706, 7000 and every 90x code. The ML wiki describes these as
 *   internal code errors, the catch-all exception, or inference server (VINO) errors.
 * - Any other ML code under these public codes (816 included) stays "Owner not confirmed".
 *   816 "Validation failed: failed check digits" can come from a model misreading a character or
 *   from the document or image itself; BigQuery cannot tell these apart.
 */
export const GENERAL_ERROR_CODES = ["4001", "5009", "5015"] as const;
export const INTERNAL_SERVICE_ERROR_ML_CODES: readonly string[] = [
  "700", "703", "706", "7000",
  "900", "901", "902", "903", "904", "905", "906", "907",
];

/**
 * Notes for ML codes, shown with live counts and the stored value in the detail panel.
 * Wording from the ML wiki names (and, for 816, the project owner). `valueLabel` names the
 * stored value shown after the text: 804 structure_fault, 801 the stored document type, 816 failed_checks.
 */
export const ML_DETAIL_NOTES: Record<string, { services: readonly string[]; label: string; valueLabel: string }> = {
  "804": { services: ["passport_ocr"], label: "ML 804 MRZ_NOT_FOUND: No MRZ found in the document", valueLabel: "structure_fault" },
  "801": {
    services: ["passport_ocr"],
    label: "ML 801 UNMATCHED_MRZ: The document type in the MRZ does not match the requested type",
    valueLabel: "stored value",
  },
  "816": { services: ["passport_ocr"], label: "ML 816: MRZ check digits failed validation", valueLabel: "failed_checks" },
};

/**
 * Services whose failures almost never carry an error code (BigQuery, production,
 * 31 Oct to 29 Nov 2026: liveness_detection 126,816 of 126,817 failures with no code;
 * cso_validation 2,607 of 2,607; biometrics 300 of 312).
 */
export const NO_CODE_SERVICES: Record<string, string> = {
  liveness_detection: "Failures of this service almost never carry an error code, so the code breakdown does not explain them.",
  cso_validation: "Failures of this service do not carry an error code, so the code breakdown does not explain them.",
  biometrics: "Failures of this service almost never carry an error code, so the code breakdown does not explain them.",
};

/** Leading digits of error_codes. Same pattern as docs/error-codes.md Section 2. */
export const CODE_REGEX_SQL = String.raw`^"?\s*(\d{3,5})`;

export interface FailureKey {
  service: string;
  /** Numeric public code, or null when error_codes is empty. */
  code: string | null;
  /** True when error_codes is not empty ({}). */
  hasErrorText: boolean;
  /** document_verification core_bridge.failure_code, or null. */
  failureCode: string | null;
  /** Key of PROVIDER_ERROR_MARKERS that matched ml_errors, or null. */
  providerMarker: string | null;
  /** First "code" number inside ml_errors (not document_verification), or null. */
  mlCode: string | null;
}

export interface Classification {
  /** Stable key for grouping rows in the error log, such as "4201" or "5015:REQUEST_CANCELLED". */
  key: string;
  code: string | null;
  reason: string;
  category: CategoryId;
  note?: string;
  /** Excluded rows are not counted as failures: legacy ValificationErrorCodes.* and junk rows. */
  excluded: boolean;
}

/** Classify one failed transaction (status = false). Pure, no I/O. */
export function classifyFailure(k: FailureKey): Classification {
  // Legacy names (2019-12 to 2020-06-08) and the 4 junk rows have text but no numeric code.
  if (k.hasErrorText && !k.code) {
    return { key: "excluded", code: null, reason: "Legacy or unparsed value", category: "unmapped", excluded: true };
  }

  if (k.service === DOCUMENT_VERIFICATION_SERVICE && k.failureCode) {
    const fc = DOCUMENT_VERIFICATION_FAILURE_CODES[k.failureCode];
    if (fc) {
      const base = ERROR_CODES[fc.publicCode];
      // Same category as the public code: count it under that code. Different: its own line.
      // General-error codes never merge: each failure_code reason keeps its own line.
      const isGeneral = (GENERAL_ERROR_CODES as readonly string[]).includes(fc.publicCode);
      const merge = Boolean(base) && base.category === fc.category && !isGeneral;
      return {
        key: merge ? fc.publicCode : `${fc.publicCode}:${k.failureCode}`,
        code: fc.publicCode,
        reason: merge ? base.reason : fc.reason,
        category: fc.category,
        note: merge ? base.note : undefined,
        excluded: false,
      };
    }
  }

  if (!k.code) {
    return { key: "no_code", code: null, reason: "No error code recorded", category: "no_code", excluded: false };
  }

  if (k.code === "5015" && k.providerMarker && PROVIDER_ERROR_MARKERS[k.providerMarker]) {
    const p = PROVIDER_ERROR_MARKERS[k.providerMarker];
    return {
      key: `5015:${k.providerMarker}`,
      code: "5015",
      reason: `${p.provider} returned an error`,
      category: "provider",
      excluded: false,
    };
  }

  if ((GENERAL_ERROR_CODES as readonly string[]).includes(k.code) && k.mlCode && INTERNAL_SERVICE_ERROR_ML_CODES.includes(k.mlCode)) {
    return {
      key: `${k.code}:internal`,
      code: k.code,
      reason: "General error, with an internal service error recorded in ml_errors",
      category: "valify_platform",
      note: "ml_errors holds ML code 700, 703, 706, 7000 or a 90x code (internal code error, catch-all exception or inference server error) for these rows.",
      excluded: false,
    };
  }

  const entry = ERROR_CODES[k.code];
  if (!entry) {
    return { key: k.code, code: k.code, reason: "New code, no reason recorded in this file", category: "unmapped", excluded: false };
  }
  return { key: k.code, code: k.code, reason: entry.reason, category: entry.category, note: entry.note, excluded: false };
}
