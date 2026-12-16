"use client";

import { useEffect, useState } from "react";
import c from "./clients.module.css";

// Last value shown per slot, kept across the remount that follows a date range change, so the
// digits roll from the old number to the new one.
const lastShown = new Map<string, string>();

/**
 * A formatted number ("1,234", "78%") whose digits roll into place like a mechanical counter:
 * transform only, 300 ms ease-out, 40 ms between digits. The real characters stay in the text
 * (transparent), so reading, copying and screen readers get the plain number; the moving 0 to 9
 * column is the digit's ::before, set by --at and --delay. Reduced motion: the global rule removes it.
 */
export function RollingNumber({ slot, text }: { slot: string; text: string }) {
  const [shown, setShown] = useState(() => lastShown.get(slot) ?? text.replace(/\d/g, "0"));

  useEffect(() => {
    lastShown.set(slot, text);
    // Two frames: paint the old digits first, then move to the new ones.
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setShown(text));
    });
    return () => cancelAnimationFrame(id);
  }, [slot, text]);

  // Right-align old and new so units line up when the length changes (9 to 12).
  const from = shown.padStart(text.length, "0").slice(-text.length);
  let n = 0;
  return (
    <span className={c.roll} data-testid={`roll-${slot}`}>
      {[...text].map((ch, i) => {
        if (!/\d/.test(ch)) return ch;
        const at = shown === text ? Number(ch) : Number(/\d/.test(from[i]) ? from[i] : "0");
        return (
          <span key={i} className={c.digit} style={{ "--at": at, "--delay": `${n++ * 40}ms` } as React.CSSProperties}>
            {ch}
          </span>
        );
      })}
    </span>
  );
}
