"use client";

import { useEffect, useId, useRef, useState } from "react";
import { serviceText } from "@/config/services";
import c from "./clients.module.css";

interface Props {
  /** Every service used in the range, with the number of clients using it. */
  options: { name: string; clients: number }[];
  selected: string[];
  onChange: (services: string[]) => void;
}

/**
 * "Services" button that opens a list of checkboxes (a popover: it floats, nothing below moves).
 * Escape or a click outside closes it and returns focus to the button.
 */
export function ServiceFilter({ options, selected, onChange }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => wrap.current && !wrap.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [open]);

  const toggle = (name: string) => onChange(selected.includes(name) ? selected.filter((s) => s !== name) : [...selected, name]);

  return (
    <div
      ref={wrap}
      className={c.filterWrap}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        className={`pp-btn pp-focus ${c.button}`}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => setOpen((o) => !o)}
        data-testid="service-filter"
      >
        {selected.length ? `Services (${selected.length})` : "Services"}
        <span aria-hidden="true" className={c.chevron}>
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open && (
        <div id={`${id}-list`} className={c.popover} role="group" aria-label="Filter by service" data-testid="service-filter-list">
          <ul className={c.optionList}>
            {options.map((o) => (
              <li key={o.name}>
                <label className={c.option}>
                  <input type="checkbox" checked={selected.includes(o.name)} onChange={() => toggle(o.name)} data-testid="service-option" data-service={o.name} />
                  <span className={c.optionName}>{serviceText(o.name)}</span>
                  <span className={c.small}>
                    {o.clients} {o.clients === 1 ? "client" : "clients"}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {selected.length > 0 && (
            <button type="button" className={`pp-btn pp-focus ${c.textLink}`} onClick={() => onChange([])}>
              Clear services
            </button>
          )}
        </div>
      )}
    </div>
  );
}
