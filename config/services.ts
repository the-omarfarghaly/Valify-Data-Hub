/**
 * Display names for services (service_name in BigQuery), shared by every page (owner, 2026-12-16).
 * Written for the Journey page. Names say what the service does, not more: for example nothing
 * confirms that "ocr" is always the Egyptian National ID, so it is "OCR". A service not listed shows
 * its stored name with spaces. Links and URL filters keep the stored service_name.
 */
export const SERVICE_LABELS: Record<string, string> = {
  ocr: "OCR",
  ocr_conf: "OCR with validity checks",
  liveness_detection: "Liveness",
  facial_recognition: "Face match",
  document_verification: "Document check",
  otp: "Phone OTP",
  email_otp: "Email OTP",
  sanction_shield: "Sanctions screening",
  sanction_shield_transliteration: "Sanctions transliteration",
  cso_validation: "CSO validation",
  ntra_validation: "NTRA validation",
  root_of_trust_iscore_person_inquiry: "Identity inquiry",
  transliteration: "Transliteration",
  egy_nid_transliteration: "National ID transliteration",
  egy_nid_watermark: "National ID watermark",
  tun_nid_ocr: "Tunisian ID OCR",
  passport_ocr: "Passport OCR",
  egy_passport_ocr: "Egyptian passport OCR",
  biometrics: "Biometrics",
  cropper: "Image cropper",
  tax_card: "Tax card",
  commercial_register: "Commercial register",
  commercial_register_advanced: "Commercial register (advanced)",
};

export function serviceLabel(svc: string): string {
  if (svc === "ocr_back") return "OCR back side";
  return SERVICE_LABELS[svc] ?? svc.replace(/_/g, " ");
}

/**
 * Usage labels from BigQuery (production, all time, checked 2026-12-16; decision P-14):
 * - Not adopted: never 1,000 calls in a month, and first used more than 90 days before the check.
 * - No longer used: at least one month with 10,000 calls or more, and no calls in the last 90 days.
 * New services (such as id_cropper, first used 2026-12-07) are not marked. Re-check when usage changes.
 */
const USAGE: Record<string, "Not adopted" | "No longer used"> = {
  aml_general_inquiry: "No longer used", // 424,124 calls; best month 39,816 (2023-08); last call 2024-12-12
  kyc: "Not adopted", // 426 calls, 2019-12 to 2023-03
  egy_driver_license_ocr: "Not adopted", // 647 calls; best month 481
  new_egy_driver_license_ocr: "Not adopted", // 375 calls; best month 374
  egy_car_license_ocr: "Not adopted", // 174 calls; best month 76
  new_egy_car_license_ocr: "Not adopted", // 3 calls
  egy_nid_watermark: "Not adopted", // 270 calls; best month 53
  tax_id: "Not adopted", // 51 calls
  egp_license_ocr: "Not adopted", // 45 calls
  commercial_register: "Not adopted", // 36 calls
  root_of_trust_outsource_person_inquiry: "Not adopted", // 13 calls
  egy_passport_ocr: "Not adopted", // 9 calls
};

/** "Not adopted", "No longer used", or null for a service in use. */
export function serviceUsage(svc: string): "Not adopted" | "No longer used" | null {
  return USAGE[svc] ?? null;
}

/** Display name with the usage label in words, for plain-text places (lists, menus). */
export function serviceText(svc: string): string {
  const usage = serviceUsage(svc);
  return usage ? `${serviceLabel(svc)} (${usage.toLowerCase()})` : serviceLabel(svc);
}
