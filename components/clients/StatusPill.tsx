"use client";

import { useId, useState } from "react";
import { AlertIcon, CheckIcon, ClockIcon, InfoIcon, StatusIcon } from "@/components/pulse/icons";
import { STATUS_LABEL, type ClientStatus } from "@/lib/clients/signals";
import c from "./clients.module.css";

const LOOK: Partial<Record<ClientStatus, { cls: string; icon: React.ReactNode }>> = {
  churned: { cls: c.risk, icon: <ClockIcon className={c.pillIcon} /> },
  stage_only: { cls: c.watch, icon: <InfoIcon className={c.pillIcon} /> },
  at_risk: { cls: c.risk, icon: <AlertIcon className={c.pillIcon} /> },
  declining: { cls: c.watch, icon: <StatusIcon status="red" className={c.pillIcon} /> },
  healthy: { cls: c.healthy, icon: <CheckIcon className={c.pillIcon} /> },
};

/**
 * Status with its reason. Healthy, Declining and At risk are pills with an icon and a word; New and
 * Not enough data are muted text. Hover or keyboard focus shows the reason sentence.
 */
export function StatusPill({ status, reason }: { status: ClientStatus; reason: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const look = LOOK[status];
  return (
    <span className={c.pillWrap} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <span
        tabIndex={0}
        className={`pp-focus ${look ? `${c.pill} ${look.cls}` : c.muted}`}
        aria-describedby={`${id}-reason`}
        data-testid="status-pill"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        {look?.icon}
        {STATUS_LABEL[status]}
      </span>
      <span id={`${id}-reason`} role="tooltip" className={open ? c.tip : "pp-sr-only"}>
        {reason}
      </span>
    </span>
  );
}
