import { getFailureBase } from "@/lib/data/failures";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { formatCairoDateTime } from "@/lib/dates";
import {
  aggregate,
  computeClientErrorLog,
  computeCodeDetail,
  computeErrorLog,
  computeSummary,
} from "@/lib/failures/compute";
import type { FailuresView as View } from "@/lib/failures/url";
import type { PeriodId } from "@/lib/service-performance/filters";
import { ErrorState } from "@/components/service-performance/ErrorState";
import { RefreshButton } from "@/components/service-performance/RefreshButton";
import { FailuresView } from "./FailuresView";
import { FailuresEmpty } from "./FailuresStates";
import s from "@/components/pulse/pulse.module.css";

interface Props {
  env: Environment;
  period: PeriodId;
  range: DateRange;
  view: View;
}

/** Results area: summary, tabs, tables and panel, plus the empty and error states. */
export async function FailuresResults({ env, period, range, view }: Props) {
  let base;
  try {
    base = await getFailureBase(env, range);
  } catch (err) {
    const msg = String((err as Error)?.message ?? err);
    const hint = /invalid_grant|invalid_rapt|reauth/i.test(msg)
      ? " (Google login expired: run gcloud auth application-default login again and update GOOGLE_SERVICE_ACCOUNT_KEY in Vercel)"
      : "";
    console.error(`Failures query failed${hint}`, err);
    return <ErrorState />;
  }

  const a = aggregate(base, { service: view.service || undefined });
  const summary = computeSummary(a);
  if (summary.transactions.current === 0) return <FailuresEmpty env={env} period={period} range={range} service={view.service} />;

  const noCode = computeCodeDetail(a, "no_code");
  const noCodeTop = noCode && noCode.services[0] ? { service: noCode.services[0].service, share: noCode.services[0].share } : null;

  return (
    <FailuresView
      env={env}
      range={range}
      service={view.service}
      initial={view}
      summary={summary}
      errorLog={computeErrorLog(a)}
      clientLog={computeClientErrorLog(a)}
      initialDetail={view.code ? computeCodeDetail(a, view.code) : null}
      noCodeTop={noCodeTop}
    />
  );
}

/** "Updated ... (Cairo time)" line in the header. Shares the request-deduped query. */
export async function FailuresUpdatedLine({ env, range }: { env: Environment; range: DateRange }) {
  let queriedAt: string | null = null;
  try {
    queriedAt = (await getFailureBase(env, range)).queriedAt;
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
