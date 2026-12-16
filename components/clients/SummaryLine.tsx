import type { PortfolioSummary } from "@/lib/clients/portfolio";
import { formatCount, formatPercent } from "@/lib/clients/format";
import { clientsConfig } from "@/lib/clients/clients.config";
import { RollingNumber } from "./RollingNumber";
import c from "./clients.module.css";

/** One muted line: active clients, clients needing attention, top 5 share of volume. */
export function SummaryLine({ summary }: { summary: PortfolioSummary }) {
  const { activeClients: active, flaggedCount: flagged, top5VolumeShare: top5 } = summary;
  return (
    <p className={c.summary} data-testid="summary-line">
      <strong>
        <RollingNumber slot="active" text={formatCount(active)} />
      </strong>{" "}
      active {active === 1 ? "client" : "clients"} ·{" "}
      <strong>
        <RollingNumber slot="flagged" text={formatCount(flagged)} />
      </strong>{" "}
      {flagged === 1 ? "needs" : "need"} attention
      {top5 !== null && (
        <>
          {" "}
          · Top {clientsConfig.topShareCount} clients make up{" "}
          <strong>
            <RollingNumber slot="top5" text={formatPercent(top5)} />
          </strong>{" "}
          of volume
        </>
      )}
    </p>
  );
}
