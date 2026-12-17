import Link from "next/link";
import type { PortfolioClient } from "@/lib/clients/portfolio";
import { STATUS_LABEL } from "@/lib/clients/signals";
import c from "./clients.module.css";

interface Props {
  /** Already ranked and cut to the maximum (attentionClients). */
  clients: PortfolioClient[];
  flaggedCount: number;
  hrefFor: (c: PortfolioClient) => string;
  onSeeAll: () => void;
}

/** Up to 5 flagged clients: name, one status dot, one sentence. No heading. */
export function AttentionCards({ clients, flaggedCount, hrefFor, onSeeAll }: Props) {
  if (clients.length === 0) {
    return (
      <p className={c.quiet} data-testid="no-flags">
        No client needs attention in this period.
      </p>
    );
  }
  return (
    <>
      <ul className={c.cards} aria-label="Clients that need attention" data-testid="attention-cards">
        {clients.map((cl, i) => (
          <li key={cl.id} className={c.cardItem}>
            <Link href={hrefFor(cl)} className={`pp-focus ${c.card}`} style={{ animationDelay: `${i * 30}ms` }} data-testid="attention-card">
              <span className={c.cardName}>
                <span className={`${c.dot} ${cl.status === "declining" || cl.status === "stage_only" ? c.dotWatch : c.dotRisk}`} aria-hidden="true" />
                <span className="pp-sr-only">{STATUS_LABEL[cl.status]}: </span>
                <span data-client-name={cl.name}>{cl.name}</span>
              </span>
              <span className={c.cardSentence}>{cl.signals[0]?.sentence}</span>
            </Link>
          </li>
        ))}
      </ul>
      {flaggedCount > clients.length && (
        <p className={c.cardsMore}>
          <button type="button" className={`pp-btn pp-focus ${c.textLink}`} onClick={onSeeAll} data-testid="see-all-flagged">
            See all {flaggedCount} flagged clients
          </button>
        </p>
      )}
    </>
  );
}
