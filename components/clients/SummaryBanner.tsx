"use client";

import { useEffect, useState } from "react";
import { AlertIcon, PieIcon, UsersIcon } from "@/components/pulse/icons";
import { clientsConfig } from "@/lib/clients/clients.config";
import { formatCount, formatPercent } from "@/lib/clients/format";
import type { PortfolioSummary } from "@/lib/clients/portfolio";
import type { ViewState } from "@/lib/clients/view";
import { RollingNumber } from "./RollingNumber";
import c from "./clients.module.css";

// Last top-share bar width, kept across the remount after a range change so the bar grows or
// shrinks from the old value, like the rolling digits.
let lastShare = 0;

interface Props {
  summary: PortfolioSummary;
  onShow: (show: ViewState["show"]) => void;
}

/**
 * The page's headline numbers: active clients, clients needing attention (of which churned, both
 * filter the list) and the top clients' share of volume with a bar. Stats enter 30 ms apart; digits
 * roll; the bar scales from its last value. Reduced motion: all at once.
 */
export function SummaryBanner({ summary, onShow }: Props) {
  const { activeClients: active, flaggedCount: flagged, churnedCount: churned, stageOnlyCount: stageOnly, top5VolumeShare: share } = summary;
  const top = clientsConfig.topShareCount;
  const [bar, setBar] = useState(lastShare);
  useEffect(() => {
    lastShare = share ?? 0;
    const id = requestAnimationFrame(() => setBar(share ?? 0));
    return () => cancelAnimationFrame(id);
  }, [share]);

  return (
    <section className={c.banner} aria-label="Summary" data-testid="summary-banner">
      <div className={`${c.stat} ${c.toneTeal}`} style={{ animationDelay: "0ms" }}>
        <span className={c.chip}>
          <UsersIcon className={c.chipIcon} />
        </span>
        <span className={c.statNumber}>
          <RollingNumber slot="active" text={formatCount(active)} />
        </span>
        <span className={c.statLabel}>active {active === 1 ? "client" : "clients"}</span>
      </div>
      <div className={`${c.stat} ${c.toneAmber}`} style={{ animationDelay: "30ms" }}>
        <span className={c.chip}>
          <AlertIcon className={c.chipIcon} />
        </span>
        <button type="button" className={`pp-btn pp-focus ${c.statButton}`} onClick={() => onShow("flagged")} data-testid="banner-flagged">
          <span className={c.statNumber}>
            <RollingNumber slot="flagged" text={formatCount(flagged)} />
          </span>
          <span className={c.statLabel}>{flagged === 1 ? "needs" : "need"} attention</span>
        </button>
        <span className={c.statSubs}>
          {churned > 0 && (
            <button type="button" className={`pp-btn pp-focus ${c.statSub}`} onClick={() => onShow("churned")} data-testid="banner-churned">
              <span className={`${c.dot} ${c.dotRisk}`} aria-hidden="true" />
              of which {formatCount(churned)} churned
            </button>
          )}
          {stageOnly > 0 && (
            <button type="button" className={`pp-btn pp-focus ${c.statSub} ${c.statSubWatch}`} onClick={() => onShow("stage")} data-testid="banner-stage">
              <span className={`${c.dot} ${c.dotWatch}`} aria-hidden="true" />
              {formatCount(stageOnly)} stage only
            </button>
          )}
        </span>
      </div>
      {share !== null && (
        <div className={`${c.stat} ${c.tonePurple}`} style={{ animationDelay: "60ms" }}>
          <span className={c.chip}>
            <PieIcon className={c.chipIcon} />
          </span>
          <span className={c.statNumber}>
            <RollingNumber slot="top5" text={formatPercent(share)} />
          </span>
          <span className={c.statLabel}>of volume from the top {top} clients</span>
          <span className={c.shareTrack} aria-hidden="true">
            <span className={c.shareFill} style={{ transform: `scaleX(${bar / 100})` }} />
          </span>
        </div>
      )}
    </section>
  );
}
