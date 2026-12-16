import { classifyFailure, type Classification } from "@/config/error-categories";
import type { FailureBase } from "@/lib/data/failures-types";

/**
 * Classifier for the base's failure signatures: null for a successful row. Service matters for the
 * document_verification and iScore rules, so results are cached per (signature, service).
 * Shared by the Failures page (compute.ts) and the Client Profile (lib/clients/profile.ts).
 */
export function signatureClassifier(base: FailureBase): (sig: number, service: string) => Classification | null {
  const perService = new Map<string, Classification>();
  return (sig, service) => {
    const s = base.signatures[sig];
    if (!s.failed) return null;
    const key = `${sig}|${service}`;
    let c = perService.get(key);
    if (!c) {
      c = classifyFailure({
        service,
        code: s.code,
        hasErrorText: Boolean(s.hasText),
        failureCode: s.failureCode,
        providerMarker: s.iscoreError ? "iscore" : null,
        mlCode: s.mlCode,
      });
      perService.set(key, c);
    }
    return c;
  };
}
