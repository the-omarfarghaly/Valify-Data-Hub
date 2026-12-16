import { formatChange } from "@/lib/clients/format";
import c from "./clients.module.css";

/** The small change under a volume ("+6%", "-38%"), read out in words. The column note explains it. */
export function VolumeChange({ pct }: { pct: number }) {
  const text = formatChange(pct);
  const words = text === "0%" ? "No change" : `${pct > 0 ? "Up" : "Down"} ${text.replace(/^[+-]/, "")}`;
  return (
    <span className={c.small}>
      <span aria-hidden="true">{text}</span>
      <span className="pp-sr-only">{words} compared with the previous period</span>
    </span>
  );
}
