import { describe, expect, it } from "vitest";
import { serviceLabel, serviceText, serviceUsage } from "@/config/services";

// One list of service display names for every page (owner, 2026-12-16: show display names).
describe("serviceLabel", () => {
  it("uses the shared display name", () => {
    expect(serviceLabel("facial_recognition")).toBe("Face match");
    expect(serviceLabel("root_of_trust_iscore_person_inquiry")).toBe("Identity inquiry");
    expect(serviceLabel("ocr")).toBe("OCR");
  });

  it("shows a service that is not listed by its stored name with spaces", () => {
    expect(serviceLabel("egy_car_license_ocr")).toBe("egy car license ocr");
  });
});

// Usage from BigQuery, production, all time, checked 2026-12-16.
describe("service usage labels", () => {
  it("marks services that never took off as Not adopted", () => {
    expect(serviceUsage("egy_car_license_ocr")).toBe("Not adopted"); // best month 76 calls
    expect(serviceUsage("kyc")).toBe("Not adopted");
    expect(serviceText("egy_car_license_ocr")).toBe("egy car license ocr (not adopted)");
  });

  it("marks a service that was heavily used and stopped as No longer used", () => {
    expect(serviceUsage("aml_general_inquiry")).toBe("No longer used"); // 39,816 calls in Aug 2023, none since Dec 2024
  });

  it("leaves used and new services unmarked", () => {
    expect(serviceUsage("ocr")).toBeNull();
    expect(serviceUsage("id_cropper")).toBeNull(); // new in Dec 2026, 1,425 calls in its first week
    expect(serviceText("facial_recognition")).toBe("Face match");
  });
});
