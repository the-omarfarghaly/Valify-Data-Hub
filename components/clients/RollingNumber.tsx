"use client";

import { useEffect, useState } from "react";
import c from "./clients.module.css";

// Last value shown per slot, kept across the remount that follows a date range change, so the
// digits roll from the old number to the new one.
const lastShown = new Map<string, string>();

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * A formatted number ("1,234", "78%") whose digits roll into place like a mechanical counter:
 * transform only, 300 ms ease-out, 40 ms between digits. Screen readers get the plain text.
 * With reduced motion the number is shown at once.
 */
export function RollingNumber({ slot, text }: { slot: string; text: string }) {
  const [from] = useState(() => lastShown.get(slot) ?? text.replace(/\d/g, "0"));
  const [shown, setShown] = useState(from);
  const [still, setStill] = useState(false);

  useEffect(() => {
    lastShown.set(slot, text);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    // Two frames: paint the old digits first, then move to the new ones.
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setShown(text));
    });
    return () => cancelAnimationFrame(id);
  }, [slot, text]);

  if (still) return <>{text}</>;
  // Right-align old and new so units line up when the length changes (9 to 12).
  const start = shown.padStart(text.length, " ").slice(-text.length);
  let digitIndex = 0;
  return (
    <>
      <span className="pp-sr-only">{text}</span>
      <span className={c.roll} aria-hidden="true" data-testid={`roll-${slot}`}>
        {[...text].map((ch, i) => {
          if (!/\d/.test(ch)) return <span key={i}>{ch}</span>;
          const at = shown === text ? Number(ch) : Number(/\d/.test(start[i]) ? start[i] : "0");
          const delay = `${digitIndex++ * 40}ms`;
          return (
            <span key={i} className={c.digit}>
              <span className={c.strip} style={{ transform: `translateY(${-at * 10}%)`, transitionDelay: delay }}>
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </>
  );
}
