import { timingSafeEqual } from "node:crypto";

/**
 * Vercel sends `Authorization: Bearer <CRON_SECRET>` to cron routes when CRON_SECRET is set.
 * Without the setting, the route refuses every call (fail closed).
 */
export function isCronRequest(authorization: string | null, secret: string | undefined = process.env.CRON_SECRET): boolean {
  if (!secret || !authorization) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(authorization);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
