import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, InfoIcon } from "@/components/pulse/icons";
import a from "./auth.module.css";

/** A message with an icon and text, so its meaning never depends on color alone. */
export function Notice({ tone = "info", children, live = false }: { tone?: "info" | "error" | "ok"; children: ReactNode; live?: boolean }) {
  const cls = tone === "error" ? `${a.notice} ${a.noticeError}` : tone === "ok" ? `${a.notice} ${a.noticeOk}` : a.notice;
  const Icon = tone === "error" ? AlertIcon : tone === "ok" ? CheckIcon : InfoIcon;
  return (
    <div className={cls} role={tone === "error" ? "alert" : live ? "status" : undefined}>
      <Icon className={a.noticeIcon} />
      <div>{children}</div>
    </div>
  );
}

export function BrandMark() {
  return (
    <span className={a.brand}>
      <svg role="img" aria-label="Valify" viewBox="0 0 2257 974" className={a.brandMark}>
        <polygon points="0,1 645,1 645,648 1607,1 2252,1 968,973" fill="currentColor" />
      </svg>
      Product Pulse
    </span>
  );
}
