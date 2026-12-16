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
