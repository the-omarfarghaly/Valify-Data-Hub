/**
 * Journey page configuration: plain labels and the data rules that can be tuned in one line.
 * Rules come from docs/Journey_Data_Spec.md; choices are logged in docs/journey/DECISIONS.md.
 */
import type { DecisionCheck, NoCallClass, SdkExitClass } from "@/lib/journey/classify";

export const journeyRules = {
  /** Spec 5.2: an ordered service list is a product when it holds this share of complete-success sessions. */
  productMinShare: 0.05,
  /** Weeks (the latest full weeks) used to find expected orders and products. Decision D-10. */
  definitionWeeks: 4,
  /**
   * Decision D-02: a bundle is left out when it has at least this many started sessions in the
   * snapshot and none is ever marked complete (spec 3.7: "that bundle never completes").
   */
  neverCompleteMinStarted: 100,
} as const;

/** Spec 3.7 class 4: what check said no. */
export const CHECK_LABELS: Record<DecisionCheck, string> = {
  liveness: "liveness",
  face_match: "face match",
  document: "document declined",
  identity: "identity inquiry, no match",
  sanctions: "sanctions match",
  id_validity: "ID data not valid or expired",
};

/** Spec S4 and S5 exit types, in plain words. */
export const SDK_EXIT_LABELS: Record<SdkExitClass, string> = {
  success: "Finished in the app",
  no_events: "No screen events logged",
  system_error: "System or network error",
  blocked: "Blocked or limit reached",
  capture_struggle: "Capture problems (manual capture, rescan, failed action)",
  user_exit: "Left through the exit dialog",
  error_exit_no_reason: "Error exit, no reason logged",
  no_terminal_event: "No final event logged",
};

/** Spec S6 sub-classes of sessions with no call. */
export const NO_CALL_LABELS: Record<NoCallClass, string> = {
  blocked: "Blocked before the first call",
  system_error: "System or network error before the first call",
  opened_and_left: "Opened the app flow and left (exit dialog)",
  opened_no_reason: "Opened the app flow, no call, no reason logged",
  log_no_events: "App log with no events",
  sdk_client_no_log: "No app log for this session",
  no_evidence: "Cause not confirmed",
};

/** SDK service names (public_sdkeventlog.service). */
export const SDK_SERVICE_LABELS: Record<string, string> = {
  ocr: "OCR",
  liveness: "Liveness",
};

export const PLATFORM_LABELS = { android: "Android", ios: "iOS" } as const;
