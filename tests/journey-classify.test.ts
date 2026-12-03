import { describe, expect, it } from "vitest";
import {
  outcomeOf,
  endReason,
  retriedServices,
  expectedOrder,
  findProducts,
  matchProduct,
  singleProduct,
  stepsReached,
  sdkExitClass,
  noCallClass,
  type LastCall,
} from "@/lib/journey/classify";

// Hand-made inputs only. These test the rules from docs/Journey_Data_Spec.md, not real numbers.

const call = (over: Partial<LastCall>): LastCall => ({
  svc: "ocr",
  ok: true,
  code: "",
  emptyLiveness: false,
  ls: "",
  sim: "",
  dv: "",
  im: "",
  hr: "",
  fdv: "",
  bdv: "",
  ex: "",
  otpv: "",
  side: "none",
  ...over,
});

describe("outcomeOf (decision D-01, spec 3.3 and 3.4)", () => {
  it("a session with no call is Not started, whatever its state", () => {
    expect(outcomeOf({ state: "open", started: false })).toBe("not_started");
    expect(outcomeOf({ state: "complete_success", started: false })).toBe("not_started");
  });
  it("complete and status true is Passed; complete and status false is Failed", () => {
    expect(outcomeOf({ state: "complete_success", started: true })).toBe("passed");
    expect(outcomeOf({ state: "complete_failed", started: true })).toBe("failed");
  });
  it("started, not complete, no recent call is Stopped before finishing", () => {
    expect(outcomeOf({ state: "ended_not_complete", started: true })).toBe("stopped");
    expect(outcomeOf({ state: "open", started: true })).toBe("stopped");
  });
  it("started, not complete, with a call in the last 10 minutes is still open", () => {
    expect(outcomeOf({ state: "open", started: true, recentCall: true })).toBe("still_open");
    // A complete session is never still open.
    expect(outcomeOf({ state: "complete_failed", started: true, recentCall: true })).toBe("failed");
  });
});

describe("endReason (spec 3.7, classes in order)", () => {
  const ctx = { seq: ["ocr_conf", "liveness_detection"], expected: ["ocr_conf", "liveness_detection", "facial_recognition"], anyBack: true };

  it("class 1: failed call with a code", () => {
    expect(endReason(call({ ok: false, code: "4201" }), ctx)).toEqual({ cls: 1, code: "4201" });
  });
  it("class 3 is checked before class 2: the empty liveness call", () => {
    expect(endReason(call({ svc: "liveness_detection", ok: false, emptyLiveness: true }), ctx)).toEqual({ cls: 3 });
    expect(endReason(call({ svc: "liveness_detection", ok: false }), ctx)).toEqual({ cls: 2 });
  });
  it("class 4: negative decisions, one per check", () => {
    expect(endReason(call({ svc: "liveness_detection", ls: "false" }), ctx)).toEqual({ cls: 4, check: "liveness" });
    expect(endReason(call({ svc: "facial_recognition", sim: "false" }), ctx)).toEqual({ cls: 4, check: "face_match" });
    expect(endReason(call({ svc: "biometrics", sim: "false" }), ctx)).toEqual({ cls: 4, check: "face_match" });
    expect(endReason(call({ svc: "document_verification", dv: "DECLINED" }), ctx)).toEqual({ cls: 4, check: "document" });
    expect(endReason(call({ svc: "root_of_trust_iscore_person_inquiry", im: "false" }), ctx)).toEqual({ cls: 4, check: "identity" });
    expect(endReason(call({ svc: "sanction_shield", im: "true" }), ctx)).toEqual({ cls: 4, check: "sanctions" });
    expect(endReason(call({ svc: "ocr_conf", bdv: "false" }), ctx)).toEqual({ cls: 4, check: "id_validity" });
    expect(endReason(call({ svc: "ocr_conf", ex: "true" }), ctx)).toEqual({ cls: 4, check: "id_validity" });
  });
  it("is_similar false on a service other than face match or biometrics is not a decision", () => {
    expect(endReason(call({ svc: "liveness_detection", sim: "false" }), { ...ctx, seq: ["liveness_detection"], expected: null })).toEqual({ cls: 7 });
  });
  it("a sanctions match is negative, a non-match is not", () => {
    expect(endReason(call({ svc: "sanction_shield", im: "false" }), { seq: ["sanction_shield"], expected: null, anyBack: false })).toEqual({ cls: 7 });
  });
  it("class 5: document check with no decision", () => {
    expect(endReason(call({ svc: "document_verification", dv: "PENDING" }), ctx)).toEqual({ cls: 5 });
    expect(endReason(call({ svc: "document_verification", dv: "" }), ctx)).toEqual({ cls: 5 });
  });
  it("class 6: the next expected step was never called", () => {
    expect(endReason(call({ svc: "liveness_detection", ls: "true" }), ctx)).toEqual({ cls: 6, missing: "facial_recognition" });
  });
  it("class 6: OCR front side only, back side never called", () => {
    const c = { seq: ["ocr"], expected: null, anyBack: false };
    expect(endReason(call({ svc: "ocr", side: "front" }), c)).toEqual({ cls: 6, missing: "ocr_back" });
    // With a back side seen earlier in the session it is not class 6.
    expect(endReason(call({ svc: "ocr", side: "front" }), { ...c, anyBack: true })).toEqual({ cls: 7 });
  });
  it("class 7 with sub-class 7a for the identity inquiry with historical_result true", () => {
    expect(endReason(call({ svc: "root_of_trust_iscore_person_inquiry", im: "true", hr: "true" }), { seq: ["root_of_trust_iscore_person_inquiry"], expected: null, anyBack: false })).toEqual({ cls: 7, sub: "7a" });
    expect(endReason(call({ svc: "egy_nid_transliteration" }), { seq: ["egy_nid_transliteration"], expected: null, anyBack: false })).toEqual({ cls: 7 });
  });
  it("the last step of the expected order with no decision is class 7, not 6", () => {
    expect(endReason(call({ svc: "facial_recognition", sim: "true" }), { ...ctx, seq: ctx.expected })).toEqual({ cls: 7 });
  });
});

describe("retriedServices (spec 3.5)", () => {
  it("counts a repeat of the same service", () => {
    expect([...retriedServices("liveness_detection:0:0:0:2")]).toEqual(["liveness_detection"]);
  });
  it("OCR counts only repeats of the same side", () => {
    // front once and back once is not a retry
    expect(retriedServices("ocr:1:1:0:0").size).toBe(0);
    expect([...retriedServices("ocr:2:1:0:0")]).toEqual(["ocr"]);
    expect([...retriedServices("ocr_conf:0:0:2:0")]).toEqual(["ocr_conf"]);
    expect([...retriedServices("ocr:0:0:0:3")]).toEqual(["ocr"]);
  });
  it("reads several services and an empty field", () => {
    expect(retriedServices("").size).toBe(0);
    expect([...retriedServices("facial_recognition:0:0:0:2,ocr:1:1:0:0,otp:0:0:0:3")].sort()).toEqual(["facial_recognition", "otp"]);
  });
});

describe("expectedOrder (spec 5.1)", () => {
  it("is the most common ordered list among complete-success sessions with 2 or more services", () => {
    const groups = [
      { seq: "a>b>c", state: "complete_success" as const, n: 50 },
      { seq: "a", state: "complete_success" as const, n: 500 }, // single service: not a candidate
      { seq: "a>b", state: "complete_success" as const, n: 40 },
      { seq: "a>b>c>d", state: "complete_failed" as const, n: 900 }, // not success: not a candidate
    ];
    expect(expectedOrder(groups)).toEqual(["a", "b", "c"]);
  });
  it("is null when no complete-success session used 2 or more services", () => {
    expect(expectedOrder([{ seq: "a", state: "complete_success", n: 9 }])).toBeNull();
  });
});

describe("findProducts (spec 5.2, decision D1)", () => {
  it("a bundle whose 5% lists are all on one path is a single product", () => {
    const groups = [
      { seq: "a>b>c", state: "complete_success" as const, n: 80 },
      { seq: "a", state: "complete_success" as const, n: 20 },
    ];
    expect(findProducts(groups, 0.05)).toEqual([{ steps: ["a", "b", "c"], prefix: false }]);
  });
  it("a bundle with lists on different paths has one product per list, prefixes marked", () => {
    const groups = [
      { seq: "ocr", state: "complete_success" as const, n: 31 },
      { seq: "ocr>live>face", state: "complete_success" as const, n: 29 },
      { seq: "live>face", state: "complete_success" as const, n: 27 },
      { seq: "passport", state: "complete_success" as const, n: 6 },
      { seq: "ocr>face", state: "complete_success" as const, n: 4 }, // under 5%: not a product
    ];
    expect(findProducts(groups, 0.05)).toEqual([
      { steps: ["ocr"], prefix: true },
      { steps: ["ocr", "live", "face"], prefix: false },
      { steps: ["live", "face"], prefix: false },
      { steps: ["passport"], prefix: false },
    ]);
  });
  it("a single-service bundle is a single-step product", () => {
    expect(findProducts([{ seq: "otp", state: "complete_success", n: 10 }], 0.05)).toEqual([{ steps: ["otp"], prefix: false }]);
  });
  it("a bundle with no complete-success session uses its most common list", () => {
    expect(findProducts([{ seq: "otp", state: "complete_failed", n: 10 }, { seq: "otp>email", state: "ended_not_complete", n: 3 }], 0.05)).toEqual([
      { steps: ["otp"], prefix: false },
    ]);
  });
  it("a bundle with no started session has no product", () => {
    expect(findProducts([{ seq: "", state: "open", n: 10 }], 0.05)).toEqual([]);
  });
});

describe("matchProduct", () => {
  const products = [
    { steps: ["ocr"], prefix: true },
    { steps: ["ocr", "live", "face"], prefix: false },
    { steps: ["live", "face"], prefix: false },
  ];
  it("an exact list goes to that product", () => {
    expect(matchProduct(["ocr"], products)).toBe(0);
    expect(matchProduct(["live", "face"], products)).toBe(2);
  });
  it("an early stop on one product's path goes to that product", () => {
    expect(matchProduct(["ocr", "live"], products)).toBe(1);
    expect(matchProduct(["live"], products)).toBe(2);
  });
  it("a list that fits no product, or more than one, is 'other' (-1)", () => {
    expect(matchProduct(["face", "ocr"], products)).toBe(-1);
    const two = [{ steps: ["a", "b"], prefix: false }, { steps: ["a", "c"], prefix: false }];
    expect(matchProduct(["a"], two)).toBe(-1);
  });
  it("a single-product bundle takes every started session", () => {
    expect(matchProduct(["x", "y"], [{ steps: ["a"], prefix: false }])).toBe(0);
  });
  it("a session with no call has no product", () => {
    expect(matchProduct([], products)).toBe(-1);
  });
});

describe("stepsReached", () => {
  it("counts the steps of the expected order reached in order from the start", () => {
    expect(stepsReached(["a", "b"], ["a", "b", "c"])).toBe(2);
    expect(stepsReached(["a", "c"], ["a", "b", "c"])).toBe(1);
    expect(stepsReached(["b"], ["a", "b", "c"])).toBe(0);
    expect(stepsReached(["a", "b", "c", "d"], ["a", "b", "c"])).toBe(3);
    expect(stepsReached([], ["a"])).toBe(0);
  });
});

describe("sdkExitClass (spec Q10 order)", () => {
  const f = { ok: false, userExit: false, errExit: false, qualitySig: false, sysErr: false, blockErr: false, qualityErr: false, hasActions: true };
  it("follows the spec order", () => {
    expect(sdkExitClass({ ...f, ok: true, sysErr: true })).toBe("success");
    expect(sdkExitClass({ ...f, hasActions: false })).toBe("no_events");
    expect(sdkExitClass({ ...f, sysErr: true, userExit: true })).toBe("system_error");
    expect(sdkExitClass({ ...f, blockErr: true })).toBe("blocked");
    expect(sdkExitClass({ ...f, qualitySig: true, userExit: true })).toBe("capture_struggle");
    expect(sdkExitClass({ ...f, userExit: true })).toBe("user_exit");
    expect(sdkExitClass({ ...f, errExit: true })).toBe("error_exit_no_reason");
    expect(sdkExitClass(f)).toBe("no_terminal_event");
  });
});

describe("noCallClass (spec Q9, S6)", () => {
  const base = { hasLog: true, gate: false, sys: false, userExit: false, hasActions: false };
  it("follows the spec order", () => {
    expect(noCallClass({ ...base, gate: true, sys: true }, true)).toBe("blocked");
    expect(noCallClass({ ...base, sys: true }, true)).toBe("system_error");
    expect(noCallClass({ ...base, userExit: true, hasActions: true }, true)).toBe("opened_and_left");
    expect(noCallClass({ ...base, hasActions: true }, true)).toBe("opened_no_reason");
    expect(noCallClass(base, true)).toBe("log_no_events");
    expect(noCallClass({ ...base, hasLog: false }, true)).toBe("sdk_client_no_log");
    expect(noCallClass({ ...base, hasLog: false }, false)).toBe("no_evidence");
  });
});

describe("singleProduct (spec 5.1)", () => {
  it("uses the expected order when there is one", () => {
    expect(singleProduct([{ seq: "a>b", state: "complete_success", n: 5 }, { seq: "a", state: "complete_success", n: 9 }]).steps).toEqual(["a", "b"]);
  });
  it("is a single step when every session calls the same one service", () => {
    expect(singleProduct([{ seq: "ocr", state: "complete_success", n: 5 }, { seq: "ocr", state: "ended_not_complete", n: 2 }]).steps).toEqual(["ocr"]);
  });
  it("has no expected order when sessions call different single services", () => {
    expect(singleProduct([{ seq: "ocr", state: "complete_success", n: 5 }, { seq: "otp", state: "complete_success", n: 2 }]).steps).toEqual([]);
  });
});
