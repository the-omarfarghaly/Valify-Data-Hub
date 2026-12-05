/**
 * Journey classification rules. Pure functions, no I/O.
 *
 * Every rule comes from docs/Journey_Data_Spec.md (section noted on each function) or from a
 * decision in docs/journey/DECISIONS.md. The SQL in sql/journey/ only extracts raw facts; this file
 * is the single place where they become outcomes, end reasons, retries, steps and products.
 */

export type SessionState = "open" | "complete_success" | "complete_failed" | "ended_not_complete";
export type Outcome = "not_started" | "passed" | "failed" | "stopped" | "still_open";

/** Decision D-01 (spec 3.3, 3.4): four mutually exclusive outcomes, plus still-open sessions kept apart. */
export function outcomeOf(s: { state: SessionState; started: boolean; recentCall?: boolean }): Outcome {
  if (!s.started) return "not_started";
  if (s.state === "complete_success") return "passed";
  if (s.state === "complete_failed") return "failed";
  // Started, not marked complete. With a call in the last 10 minutes it may still be in progress.
  return s.recentCall ? "still_open" : "stopped";
}

/** Facts of the last call of a session (spec 3.7). Empty string = no value. */
export interface LastCall {
  svc: string;
  ok: boolean;
  code: string;
  emptyLiveness: boolean;
  /** liveness_status, is_similar, document outcome, is_match, historical_result (lower case except dv). */
  ls: string;
  sim: string;
  dv: string;
  im: string;
  hr: string;
  /** ocr_conf front and back validity, expired. */
  fdv: string;
  bdv: string;
  ex: string;
  otpv: string;
  side: "front" | "back" | "both" | "none" | "";
}

export type DecisionCheck = "liveness" | "face_match" | "document" | "identity" | "sanctions" | "id_validity";

export type EndReason =
  | { cls: 1; code: string }
  | { cls: 2 }
  | { cls: 3 }
  | { cls: 4; check: DecisionCheck }
  | { cls: 5 }
  | { cls: 6; missing: string }
  | { cls: 7; sub?: "7a" };

export const IDENTITY_INQUIRY = "root_of_trust_iscore_person_inquiry";
export const OCR_SERVICES = ["ocr", "ocr_conf"] as const;
const isOcr = (svc: string) => (OCR_SERVICES as readonly string[]).includes(svc);

/** Spec 3.7, section 4 class 4: the negative decision on a call, if any. */
export function negativeDecision(l: LastCall): DecisionCheck | null {
  if (l.ls === "false") return "liveness";
  if ((l.svc === "facial_recognition" || l.svc === "biometrics") && l.sim === "false") return "face_match";
  if (l.dv === "DECLINED") return "document";
  if (l.svc === IDENTITY_INQUIRY && l.im === "false") return "identity";
  if (l.svc === "sanction_shield" && l.im === "true") return "sanctions";
  if (l.svc === "ocr_conf" && (l.fdv === "false" || l.bdv === "false" || l.ex === "true")) return "id_validity";
  return null;
}

/**
 * Spec 3.7: end reason class, from the last call of a started session that did not pass.
 * Classes are applied in order; class 3 (empty liveness) is checked before class 2 because it is a
 * failed call with no code.
 */
export function endReason(l: LastCall, ctx: { seq: string[]; expected: string[] | null; anyBack: boolean }): EndReason {
  if (!l.ok) {
    if (l.code) return { cls: 1, code: l.code };
    if (l.emptyLiveness) return { cls: 3 };
    return { cls: 2 };
  }
  const check = negativeDecision(l);
  if (check) return { cls: 4, check };
  if (l.dv === "FAILED" || l.dv === "PENDING" || (l.svc === "document_verification" && !l.dv)) return { cls: 5 };
  // Class 6. OCR back side first: spec T3 counts "front only, back never called" before the next service.
  if (isOcr(l.svc) && l.side === "front" && !ctx.anyBack) return { cls: 6, missing: "ocr_back" };
  if (ctx.expected) {
    const i = ctx.expected.indexOf(l.svc);
    if (i >= 0 && i < ctx.expected.length - 1 && !ctx.seq.includes(ctx.expected[i + 1])) {
      return { cls: 6, missing: ctx.expected[i + 1] };
    }
  }
  if (l.svc === IDENTITY_INQUIRY && l.hr === "true") return { cls: 7, sub: "7a" };
  return { cls: 7 };
}

/**
 * Spec 3.5: services retried in a session. Input is the `multi` field of the server query:
 * "svc:front:back:both:none" per service called more than once, counts capped at 3.
 * OCR counts only repeats of the same side; other services count any repeat.
 */
export function retriedServices(multi: string): Set<string> {
  const out = new Set<string>();
  if (!multi) return out;
  for (const part of multi.split(",")) {
    const [svc, ...nums] = part.split(":");
    const [f, b, fb, nn] = nums.map(Number);
    if (isOcr(svc) ? f >= 2 || b >= 2 || fb >= 2 || nn >= 2 : f + b + fb + nn >= 2) out.add(svc);
  }
  return out;
}

export interface SeqGroup {
  seq: string;
  state: SessionState;
  n: number;
}

const split = (seq: string) => (seq ? seq.split(">") : []);

function countBySeq(groups: readonly SeqGroup[], pick: (g: SeqGroup) => boolean): Map<string, number> {
  const m = new Map<string, number>();
  for (const g of groups) if (g.seq && pick(g)) m.set(g.seq, (m.get(g.seq) ?? 0) + g.n);
  return m;
}

function top(m: Map<string, number>): string | null {
  let best: string | null = null;
  let bestN = -1;
  // Ties break alphabetically so the result does not depend on input order.
  for (const [k, n] of m) if (n > bestN || (n === bestN && best !== null && k < best)) [best, bestN] = [k, n];
  return best;
}

/** Spec 5.1: the most common ordered list among complete-success sessions with 2 or more services. */
export function expectedOrder(groups: readonly SeqGroup[]): string[] | null {
  const best = top(countBySeq(groups, (g) => g.state === "complete_success" && g.seq.includes(">")));
  return best ? split(best) : null;
}

export interface ProductDef {
  steps: string[];
  /** Spec 5.2 "Prefix": the list is the start of a longer product. */
  prefix: boolean;
}

const startsWith = (a: readonly string[], b: readonly string[]) => b.length <= a.length && b.every((s, i) => a[i] === s);

/**
 * Spec 5.2 and decision D1: products of one bundle.
 * - Candidates: ordered lists holding `minShare` or more of the bundle's complete-success sessions.
 * - If every candidate lies on the path of the bundle's main list (spec 5.1, or the most common
 *   success list for a single-service bundle), the bundle has one product: that main list.
 * - Otherwise each candidate is a product (Clients K, J and H in the spec), most sessions first.
 * - A bundle with no complete-success session uses its most common started list.
 */
export function findProducts(groups: readonly SeqGroup[], minShare: number): ProductDef[] {
  const ok = countBySeq(groups, (g) => g.state === "complete_success");
  const totalOk = [...ok.values()].reduce((a, b) => a + b, 0);
  if (totalOk === 0) {
    const any = top(countBySeq(groups, () => true));
    return any ? [{ steps: split(any), prefix: false }] : [];
  }
  const main = expectedOrder(groups) ?? split(top(ok)!);
  const candidates = [...ok.entries()]
    .filter(([, n]) => n / totalOk >= minShare)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .map(([s]) => split(s));
  if (candidates.every((c) => startsWith(main, c))) return [{ steps: main, prefix: false }];
  return candidates.map((steps) => ({
    steps,
    prefix: candidates.some((o) => o.length > steps.length && startsWith(o, steps)),
  }));
}

/**
 * Spec 5.1, for bundles that decision D1 does not split into products: one expected order.
 * - The expected order (2 or more services) when the bundle has one.
 * - Otherwise, a bundle whose started sessions all call one and the same single service is a
 *   single-step product.
 * - Otherwise there is no expected order: an empty list (the "No expected order" state).
 */
export function singleProduct(groups: readonly SeqGroup[]): ProductDef {
  const order = expectedOrder(groups);
  if (order) return { steps: order, prefix: false };
  const lists = new Set(groups.filter((g) => g.seq && g.n > 0).map((g) => g.seq));
  if (lists.size === 1) {
    const only = [...lists][0];
    if (!only.includes(">")) return { steps: [only], prefix: false };
  }
  return { steps: [], prefix: false };
}

/**
 * Which product a started session belongs to. Returns the product index, or -1 for "other":
 * no call, a list that fits no product, or an early stop that fits more than one.
 * A single-product bundle takes every started session (on the path or not).
 */
export function matchProduct(seq: readonly string[], products: readonly ProductDef[]): number {
  if (seq.length === 0 || products.length === 0) return -1;
  if (products.length === 1) return 0;
  const exact = products.findIndex((p) => p.steps.length === seq.length && startsWith(p.steps, seq));
  if (exact >= 0) return exact;
  const longer = products.flatMap((p, i) => (p.steps.length > seq.length && startsWith(p.steps, seq) ? [i] : []));
  return longer.length === 1 ? longer[0] : -1;
}

/** How many steps of the expected order a session reached, in order from the first (spec A9). */
export function stepsReached(seq: readonly string[], expected: readonly string[]): number {
  let i = 0;
  while (i < expected.length && seq[i] === expected[i]) i++;
  return i;
}

export interface SdkLogFlags {
  ok: boolean;
  userExit: boolean;
  errExit: boolean;
  qualitySig: boolean;
  sysErr: boolean;
  blockErr: boolean;
  qualityErr: boolean;
  hasActions: boolean;
}

export type SdkExitClass =
  | "success"
  | "no_events"
  | "system_error"
  | "blocked"
  | "capture_struggle"
  | "user_exit"
  | "error_exit_no_reason"
  | "no_terminal_event";

/** Spec S4 and S5, order of query Q10: how one SDK run ended. */
export function sdkExitClass(f: SdkLogFlags): SdkExitClass {
  if (f.ok) return "success";
  if (!f.hasActions) return "no_events";
  if (f.sysErr) return "system_error";
  if (f.blockErr) return "blocked";
  if (f.qualityErr || f.qualitySig) return "capture_struggle";
  if (f.userExit) return "user_exit";
  if (f.errExit) return "error_exit_no_reason";
  return "no_terminal_event";
}

export type NoCallClass =
  | "blocked"
  | "system_error"
  | "opened_and_left"
  | "opened_no_reason"
  | "log_no_events"
  | "sdk_client_no_log"
  | "no_evidence";

/** Spec S6 and S7, order of query Q9: what the app shows for a session with no call. */
export function noCallClass(
  f: { hasLog: boolean; gate: boolean; sys: boolean; userExit: boolean; hasActions: boolean },
  clientHasSdk: boolean,
): NoCallClass {
  if (f.hasLog) {
    if (f.gate) return "blocked";
    if (f.sys) return "system_error";
    if (f.userExit) return "opened_and_left";
    if (f.hasActions) return "opened_no_reason";
    return "log_no_events";
  }
  return clientHasSdk ? "sdk_client_no_log" : "no_evidence";
}
