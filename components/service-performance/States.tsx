import Link from "next/link";
import type { Environment } from "@/lib/data/service-performance-types";
import { filtersToQuery, type PeriodId } from "@/lib/service-performance/filters";
import s from "@/components/pulse/pulse.module.css";

const SKEL_ROWS = ["70%", "55%", "80%", "60%", "75%", "50%", "65%", "58%"];

export function LoadingState() {
  return (
    <section aria-busy="true" aria-label="Loading services" className={s.stack}>
      <div className={s.summary}>
        {[1, 2, 3].map((k) => (
          <div key={k} className={s.skelCard}>
            <span className="pp-skel" style={{ width: 40, height: 40, borderRadius: 12 }} />
            <div className={s.skelCol}>
              <span className="pp-skel" style={{ width: 44, height: 22 }} />
              <span className="pp-skel" style={{ width: 110, height: 12 }} />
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
            <span className="pp-skel" style={{ height: 24, width: "80%", borderRadius: 999 }} />
          </div>
        ))}
      </div>
      <span className="pp-sr-only" role="status">
        Loading data
      </span>
    </section>
  );
}

export function EmptyState({ env, period }: { env: Environment; period: PeriodId }) {
  const envLabel = env === "production" ? "Production" : "Stage";
  const other: Environment = env === "production" ? "stage" : "production";
  return (
    <section role="status" className={s.empty}>
      <svg aria-hidden="true" viewBox="0 0 220 130" className={s.emptyArt}>
        <circle cx="110" cy="70" r="56" fill="none" stroke="#5DBCC3" strokeOpacity="0.25" strokeWidth="1.5" />
        <circle cx="110" cy="70" r="38" fill="none" stroke="#4A90B8" strokeOpacity="0.22" strokeWidth="1.5" />
        <circle cx="110" cy="70" r="20" fill="none" stroke="#6B5B95" strokeOpacity="0.22" strokeWidth="1.5" />
        <path
          d="M20 108 L70 108 L90 96 L130 96 L150 108 L200 108"
          fill="none"
          stroke="#5DBCC3"
          strokeOpacity="0.5"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="4 6"
        />
        <path d="M100 70h20" stroke="#4A90B8" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <h2 className={s.h2}>No calls in {envLabel} for this period</h2>
      <p className={s.muted}>Try a longer period, or switch to another environment.</p>
      <div className={s.actions}>
        <Link className={`pp-btn ${s.primary}`} href={`/service-performance${filtersToQuery({ env: other, period: "30" })}`} scroll={false}>
          Switch to {other === "production" ? "Production" : "Stage"}
        </Link>
        {period !== "90" && (
          <Link className={`pp-btn ${s.secondary}`} href={`/service-performance${filtersToQuery({ env, period: "90" })}`} scroll={false}>
            Show last 90 days
          </Link>
        )}
      </div>
    </section>
  );
}
