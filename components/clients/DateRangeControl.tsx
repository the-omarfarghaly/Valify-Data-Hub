"use client";

import { useState, type FormEvent } from "react";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { RANGE_PRESETS, type RangePreset } from "@/lib/clients/range";
import { useClientsNav } from "./useClientsNav";
import c from "./clients.module.css";

interface Props {
  env: Environment;
  preset: RangePreset;
  range: DateRange;
  today: string;
}

/** Last 30 days | Last 90 days | Custom. Custom opens a From / To form. Every change updates the URL. */
export function DateRangeControl({ env, preset, range, today }: Props) {
  const { go } = useClientsNav();
  const [customOpen, setCustomOpen] = useState(preset === "custom");
  const [from, setFrom] = useState(range.start);
  const [to, setTo] = useState(range.end);
  const [error, setError] = useState<string | null>(null);

  const apply = (e: FormEvent) => {
    e.preventDefault();
    if (!from || !to) return setError("Pick both dates.");
    if (from > to) return setError("The start date must be on or before the end date.");
    if (to > today) return setError("The end date cannot be after today.");
    setError(null);
    go({ env, preset: "custom", range: { start: from, end: to } });
  };

  return (
    <>
      <div role="group" aria-label="Date range" className={c.seg}>
        {RANGE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            data-testid={`range-${p.id}`}
            className={`pp-btn ${c.segBtn}`}
            aria-pressed={preset === p.id && !customOpen}
            onClick={() => {
              setCustomOpen(false);
              setError(null);
              if (preset !== p.id) go({ env, preset: p.id });
            }}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          data-testid="range-custom"
          className={`pp-btn ${c.segBtn}`}
          aria-pressed={preset === "custom" || customOpen}
          aria-expanded={customOpen}
          aria-controls="clients-custom-range"
          onClick={() => setCustomOpen(true)}
        >
          Custom
        </button>
      </div>
      {customOpen && (
        <form id="clients-custom-range" className={c.customForm} onSubmit={apply} aria-label="Custom date range" noValidate>
          <label className={c.field}>
            Start date
            <input className={`pp-focus ${c.dateInput}`} type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className={c.field}>
            End date
            <input className={`pp-focus ${c.dateInput}`} type="date" value={to} max={today} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button type="submit" className={`pp-btn ${c.button}`} data-testid="range-apply">
            Apply dates
          </button>
          {error && (
            <span role="alert" className={c.formError}>
              {error}
            </span>
          )}
        </form>
      )}
    </>
  );
}
