import { getServicePerformance } from "@/lib/data/service-performance";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { formatCairoDateTime } from "@/lib/dates";
import type { PeriodId } from "@/lib/service-performance/filters";
import { buildViewModel } from "@/lib/service-performance/view-model";
import type { Sort } from "@/lib/service-performance/sort";
import { ErrorState } from "./ErrorState";
import { RefreshButton } from "./RefreshButton";
import { ResultsView } from "./ResultsView";
import { EmptyState } from "./States";
import s from "@/components/pulse/pulse.module.css";

interface Props {
  env: Environment;
  period: PeriodId;
  range: DateRange;
  sort: Sort;
}

/** Results area: table, summary, and the empty, error and not-enough-data states. */
export async function Results({ env, period, range, sort }: Props) {
  let data;
  try {
    data = await getServicePerformance(env, range);
  } catch (err) {
    const msg = String((err as Error)?.message ?? err);
    // invalid_grant / invalid_rapt: a personal Google login expired or needs re-authentication.
    const hint = /invalid_grant|invalid_rapt|reauth/i.test(msg)
      ? " (Google login expired: run gcloud auth application-default login again and update GOOGLE_SERVICE_ACCOUNT_KEY in Vercel)"
      : "";
    console.error(`Service Performance query failed${hint}`, err);
    return <ErrorState />;
  }
  const vm = buildViewModel(data.rows);
  if (vm.total === 0) return <EmptyState env={env} period={period} />;
  return <ResultsView vm={vm} env={env} prevEnd={data.previous.end} initialSort={sort} />;
}

/** "Updated ... (Cairo time)" line in the header. Shares the same request-deduped query as Results. */
export async function UpdatedLine({ env, range }: Pick<Props, "env" | "range">) {
  let queriedAt: string | null = null;
  try {
    queriedAt = (await getServicePerformance(env, range)).queriedAt;
  } catch {
    queriedAt = null;
  }
  return (
    <p className={s.updated}>
      {queriedAt ? <span>Updated {formatCairoDateTime(queriedAt)} (Cairo time)</span> : <span>Not updated</span>}
      <RefreshButton />
    </p>
  );
}

export function UpdatedLineFallback() {
  return (
    <p className={s.updated}>
      <span className="pp-skel" style={{ width: 240, height: 12 }} aria-hidden="true" />
    </p>
  );
}
