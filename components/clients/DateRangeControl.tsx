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

  const problem = (start: string, end: string) =>
    !start || !end ? "Pick both dates." : start > end ? "Pick a start date on or before the end date." : end > today ? "Pick an end date no later than today." : null;

  const apply = (e: FormEvent) => {
    e.preventDefault();
    const p = problem(from, to);
    setError(p);
    if (!p) go({ env, preset: "custom", range: { start: from, end: to } });
  };

  // Check when a field is left (both filled), clear as soon as either is edited.
  const onBlur = () => {
    if (from && to) setError(problem(from, to));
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
            <input className={`pp-focus ${c.dateInput}`} type="date" value={from} max={today} onChange={(e) => {
                setFrom(e.target.value);
                setError(null);
              }} onBlur={onBlur} aria-invalid={!!error} />
          </label>
          <label className={c.field}>
            End date
            <input className={`pp-focus ${c.dateInput}`} type="date" value={to} max={today} onChange={(e) => {
                setTo(e.target.value);
                setError(null);
              }} onBlur={onBlur} aria-invalid={!!error} />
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
