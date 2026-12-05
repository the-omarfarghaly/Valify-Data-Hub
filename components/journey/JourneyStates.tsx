import Link from "next/link";
import { AlertIcon, ClockIcon, InfoIcon } from "@/components/pulse/icons";
import s from "@/components/pulse/pulse.module.css";
import j from "./journey.module.css";

const SKEL_ROWS = ["70%", "55%", "80%", "60%", "75%", "50%", "65%"];

export function JourneyLoading() {
  return (
    <section aria-busy="true" aria-label="Loading journey data" className={s.stack}>
      <span className="pp-skel" style={{ width: "60%", height: 24 }} />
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

export function JourneyEmpty({ envLabel, href }: { envLabel: string; href: string | null }) {
  return (
    <section role="status" className={s.empty}>
      <svg aria-hidden="true" viewBox="0 0 220 130" className={s.emptyArt}>
        <circle cx="110" cy="70" r="56" fill="none" stroke="#5DBCC3" strokeOpacity="0.25" strokeWidth="1.5" />
        <circle cx="110" cy="70" r="38" fill="none" stroke="#4A90B8" strokeOpacity="0.22" strokeWidth="1.5" />
        <circle cx="110" cy="70" r="20" fill="none" stroke="#6B5B95" strokeOpacity="0.22" strokeWidth="1.5" />
        <path d="M100 70h20" stroke="#4A90B8" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <h2 className={s.h2}>No sessions in {envLabel} for this period and data source</h2>
      <p className={s.muted}>Try the last 4 weeks, or all clients.</p>
      {href && (
        <div className={s.actions}>
          <Link className={`pp-btn ${s.primary}`} href={href} scroll={false}>
            Show last 4 weeks, all clients
          </Link>
        </div>
      )}
    </section>
  );
}

export function JourneyNotice({ kind, title, body }: { kind: "info" | "stale"; title: string; body: string }) {
  return (
    <div className={s.banner} role="note">
      {kind === "stale" ? <ClockIcon className={s.icon18} /> : <InfoIcon className={s.icon18} />}
      <div className={s.bannerBody}>
        <strong>{title}</strong>
        <span>{body}</span>
      </div>
    </div>
  );
}

export function JourneyError({ onRetry, detail }: { onRetry?: () => void; detail?: string }) {
  return (
    <section role="alert" className={s.error}>
      <span className={s.errIcon}>
        <AlertIcon className={s.icon20} />
      </span>
      <div className={s.errBody}>
        <h2 className={s.errTitle}>The journey data could not be loaded</h2>
        <p className={s.muted}>
          {detail ?? "Nothing is wrong with your filters. Try again; if it keeps failing, the snapshot file may be missing or damaged."}
        </p>
        {onRetry && (
          <div>
            <button type="button" className={`pp-btn pp-focus ${s.primary}`} onClick={onRetry}>
              Try again
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export function Footnotes({ items }: { items: string[] }) {
  return (
    <div className={j.footnotes}>
      {items.map((t) => (
        <p key={t} className={s.footnote}>
          {t}
        </p>
      ))}
    </div>
  );
}
