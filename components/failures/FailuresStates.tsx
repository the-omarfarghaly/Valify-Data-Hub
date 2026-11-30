import Link from "next/link";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { filtersToQuery, type PeriodId } from "@/lib/service-performance/filters";
import s from "@/components/pulse/pulse.module.css";
import f from "./failures.module.css";

const SKEL_ROWS = ["70%", "55%", "80%", "60%", "75%", "50%", "65%"];

export function FailuresLoading() {
  return (
    <section aria-busy="true" aria-label="Loading failures" className={s.stack}>
      <div className={f.kpiRow}>
        {[1, 2].map((k) => (
          <div key={k} className={s.skelCard}>
            <div className={s.skelCol}>
              <span className="pp-skel" style={{ width: 90, height: 22 }} />
              <span className="pp-skel" style={{ width: 160, height: 12 }} />
            </div>
          </div>
        ))}
      </div>
      <div className={f.tiles}>
        {[1, 2, 3, 4, 5, 6, 7, 8].map((k) => (
          <div key={k} className={s.skelCard}>
            <div className={s.skelCol}>
              <span className="pp-skel" style={{ width: 120, height: 12 }} />
              <span className="pp-skel" style={{ width: 70, height: 20 }} />
              <span className="pp-skel" style={{ width: 150, height: 12 }} />
            </div>
          </div>
        ))}
      </div>
      <div className={s.skelTable}>
        <div className={s.skelHead} />
        {SKEL_ROWS.map((w, i) => (
          <div key={i} className={s.skelRow}>
            <span className="pp-skel" style={{ height: 12, width: w }} />
            <span className="pp-skel" style={{ height: 12, width: "70%" }} />
            <span className="pp-skel" style={{ height: 12, width: "60%" }} />
            <span className="pp-skel" style={{ height: 12, width: "75%" }} />
            <span className="pp-skel" style={{ height: 12, width: "50%" }} />
            <span className="pp-skel" style={{ height: 12, width: "65%" }} />
          </div>
        ))}
      </div>
      <span className="pp-sr-only" role="status">
        Loading data
      </span>
    </section>
  );
}

export function FailuresEmpty({ env, period, range, service }: { env: Environment; period: PeriodId; range: DateRange; service: string }) {
  const envLabel = env === "production" ? "Production" : "Stage";
  const svc = service ? `&service=${encodeURIComponent(service)}` : "";
  const q90 = filtersToQuery({ env, period: "90" });
  const href90 = `/failures${q90}${svc ? (q90 ? svc : `?${svc.slice(1)}`) : ""}`;
  return (
    <section role="status" className={s.empty}>
      <svg aria-hidden="true" viewBox="0 0 220 130" className={s.emptyArt}>
        <circle cx="110" cy="70" r="56" fill="none" stroke="#5DBCC3" strokeOpacity="0.25" strokeWidth="1.5" />
        <circle cx="110" cy="70" r="38" fill="none" stroke="#4A90B8" strokeOpacity="0.22" strokeWidth="1.5" />
        <circle cx="110" cy="70" r="20" fill="none" stroke="#6B5B95" strokeOpacity="0.22" strokeWidth="1.5" />
        <path d="M100 70h20" stroke="#4A90B8" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <h2 className={s.h2}>
        No transactions in {envLabel}
        {service ? ` for ${service}` : ""} in this period
      </h2>
      <p className={s.muted}>Try a wider date range{service ? ", or show all services" : ""}.</p>
      <div className={s.actions}>
        {period !== "90" && (
          <Link className={`pp-btn ${s.primary}`} href={href90} scroll={false}>
            Show last 90 days
          </Link>
        )}
        {service && (
          <Link className={`pp-btn ${s.secondary}`} href={`/failures${filtersToQuery({ env, period, range })}`} scroll={false}>
            Show all services
          </Link>
        )}
      </div>
    </section>
  );
}
