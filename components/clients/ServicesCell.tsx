"use client";

import { useState } from "react";
import { clientsConfig } from "@/lib/clients/clients.config";
import c from "./clients.module.css";

/** Service names ranked by volume, on one line. More than 3: the top 3 and a "+N more" toggle. */
export function ServicesCell({ names }: { names: string[] }) {
  const [open, setOpen] = useState(false);
  if (names.length === 0) return <span className={c.muted}>No calls in this period</span>;
  const visible = clientsConfig.visibleServices;
  const hidden = names.length - visible;
  if (hidden <= 0) return <>{names.join(", ")}</>;
  return (
    <>
      {names.slice(0, visible).join(", ")}
      {open && <span className={c.more}>, {names.slice(visible).join(", ")}</span>}
      <button
        type="button"
        className={`pp-btn pp-focus ${c.toggle}`}
        aria-expanded={open}
        data-testid="services-toggle"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "Show less" : `+${hidden} more`}
      </button>
    </>
  );
}
