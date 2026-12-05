"use client";

import { useEffect, useId, useRef, useState } from "react";
import j from "./journey.module.css";

const TIP_APP = "This client uses our mobile SDK. Open the row to see screens, how sessions ended in the app, and who came back.";
const TIP_SERVER = "This client calls our API directly. Only server steps are visible.";

interface Props {
  hasApp: boolean;
  /** Share of this client's sessions with app data in the period (App + server only). */
  appShare: number | null;
}

/**
 * Data source badge. Hover or keyboard focus shows a tooltip; a click, tap, Enter or Space opens a
 * popover with the app data coverage. Escape or a click outside closes it.
 */
export function SourceBadge({ hasApp, appShare }: Props) {
  const id = useId();
  const [hover, setHover] = useState(false);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [open]);

  const tip = hasApp ? TIP_APP : TIP_SERVER;
  const share = appShare === null ? null : Math.round(appShare * 100);
  const showTip = hover && !open;

  return (
    <span
      ref={wrap}
      className={j.badgeWrap}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          setHover(false);
        }
      }}
    >
      <button
        type="button"
        className={`pp-btn pp-focus ${j.badge} ${hasApp ? "" : j.badgeServer}`}
        aria-describedby={showTip ? `${id}-tip` : undefined}
        aria-expanded={open}
        aria-controls={`${id}-pop`}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        {hasApp ? "App + server" : "Server only"}
      </button>
      {showTip && (
        <span role="tooltip" id={`${id}-tip`} className={j.tip}>
          {tip}
        </span>
      )}
      <span id={`${id}-pop`} className={j.tip} hidden={!open} role="note">
        <p>{tip}</p>
        {hasApp && share !== null && <p>App data exists for {share}% of this client&apos;s sessions. Android and iOS only. No web SDK data.</p>}
      </span>
    </span>
  );
}
