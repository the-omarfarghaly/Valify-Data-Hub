import { getFailureBase } from "@/lib/data/failures";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { ServiceSelect } from "./ServiceSelect";

/** Service filter. Options are the services with transactions in the selected or previous period. */
export async function ServiceFilter({ env, range, value }: { env: Environment; range: DateRange; value: string }) {
  let options: string[] = [];
  try {
    options = [...(await getFailureBase(env, range)).services].sort((a, b) => a.localeCompare(b));
  } catch {
    options = [];
  }
  if (value && !options.includes(value)) options = [value, ...options];
  return <ServiceSelect options={options} value={value} />;
}
