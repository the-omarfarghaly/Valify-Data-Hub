"use server";

import { assertAccess } from "@/lib/auth/guard";
import { getCodeDetail, type CodeDetail } from "@/lib/data/failures";
import { ENVIRONMENTS, type Environment } from "@/lib/data/service-performance-types";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Detail for one code (or split reason), loaded when the detail panel opens. Reads the same
 * cached query as the page, so it does not run BigQuery again within 12 hours.
 */
export async function loadCodeDetail(
  env: Environment,
  start: string,
  end: string,
  service: string,
  key: string,
): Promise<CodeDetail | null> {
  await assertAccess();
  if (!ENVIRONMENTS.includes(env) || !ISO_DATE.test(start) || !ISO_DATE.test(end) || key.length > 100) {
    throw new Error("Invalid detail request");
  }
  return getCodeDetail(env, { start, end }, key, { service: service || undefined });
}
