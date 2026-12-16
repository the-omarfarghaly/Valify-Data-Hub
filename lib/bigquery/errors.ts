/** Log a failed page query, with a hint when the personal Google login expired (HANDOVER 7.1). */
export function logQueryFailure(page: string, err: unknown): void {
  const msg = String((err as Error)?.message ?? err);
  // invalid_grant / invalid_rapt: a personal Google login expired or needs re-authentication.
  const hint = /invalid_grant|invalid_rapt|reauth/i.test(msg)
    ? " (Google login expired: run gcloud auth application-default login again and update GOOGLE_SERVICE_ACCOUNT_KEY in Vercel)"
    : "";
  console.error(`${page} query failed${hint}`, err);
}
