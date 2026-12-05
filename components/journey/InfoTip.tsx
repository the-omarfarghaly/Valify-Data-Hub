"use client";

import { useEffect, useId, useRef, useState } from "react";
import j from "./journey.module.css";

/**
 * Small "i" note. Hover or keyboard focus shows it; a click or tap pins it open; Escape or a click
 * outside closes it.
 */
export function InfoTip({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId();
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!pinned) return;
    const onDoc = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setPinned(false);
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [pinned]);

  const open = hover || pinned;
  return (
    <span
      ref={wrap}
      className={j.badgeWrap}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setPinned(false);
          setHover(false);
        }
      }}
    >
      <button
        type="button"
        className={`pp-btn pp-focus ${j.info}`}
        aria-label={label}
        aria-describedby={open ? `${id}-tip` : undefined}
        aria-expanded={pinned}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        onClick={(e) => {
          e.stopPropagation();
          setPinned((p) => !p);
        }}
      >
        i
      </button>
      {open && (
        <span role="tooltip" id={`${id}-tip`} className={j.tip}>
          {children}
        </span>
      )}
    </span>
  );
}
