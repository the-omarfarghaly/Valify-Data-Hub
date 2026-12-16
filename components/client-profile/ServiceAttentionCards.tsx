"use client";

import { rowId, type ServiceSignal } from "@/lib/clients/profile";
import { STATUS_LABEL } from "@/lib/clients/signals";
import c from "@/components/clients/clients.module.css";
import p from "./client-profile.module.css";

/** Scroll to a service's row, focus it and replay the highlight. */
function jumpToRow(service: string) {
  const row = document.getElementById(rowId(service));
  if (!row) return;
  row.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  row.focus({ preventScroll: true });
  row.classList.remove(p.flash);
  void row.getBoundingClientRect(); // restart the fade when the same card is clicked again
  row.classList.add(p.flash);
}

/** Up to 3 service signals: dot, change sentence, peer sentence. A click jumps to the service row. */
export function ServiceAttentionCards({ signals }: { signals: ServiceSignal[] }) {
  if (signals.length === 0) {
    return (
      <p className={c.quiet} data-testid="no-signals">
        Nothing needs attention for this client in this period.
      </p>
    );
  }
  return (
    <ul className={`${c.cards} ${p.cards}`} aria-label="Services that need attention" data-testid="service-cards">
      {signals.map((s, i) => (
        <li key={s.service} className={c.cardItem}>
          <button
            type="button"
            className={`pp-focus ${c.card} ${p.cardButton}`}
            style={{ animationDelay: `${i * 40}ms` }}
            onClick={() => jumpToRow(s.service)}
            data-testid="service-card"
            data-service={s.service}
          >
            <span className={p.cardLine}>
              <span className={`${c.dot} ${s.severity === "risk" ? c.dotRisk : c.dotWatch}`} aria-hidden="true" />
              <span className="pp-sr-only">{s.severity === "risk" ? STATUS_LABEL.at_risk : STATUS_LABEL.declining}: </span>
              <span className={c.cardSentence}>{s.sentence}.</span>
            </span>
            {s.peerSentence && <span className={p.peer}>{s.peerSentence}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
