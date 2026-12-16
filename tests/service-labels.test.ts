import { describe, expect, it } from "vitest";
import { serviceLabel } from "@/config/services";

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
