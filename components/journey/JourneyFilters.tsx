"use client";

import { usePathname, useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { formatRange } from "@/lib/dates";
import { JOURNEY_PRESETS, journeyQuery, SOURCE_OPTIONS, type JourneyPeriodId, type SourceFilter } from "@/lib/journey/period";
import type { Env } from "@/lib/journey/types";
import { InfoTip } from "./InfoTip";
import { SourceNote } from "./SourceNote";
import s from "@/components/pulse/pulse.module.css";

interface Props {
  env: Env;
  period: JourneyPeriodId;
  source: SourceFilter;
  cur: { start: string; end: string };
  prev: { start: string; end: string } | null;
  /** First Monday and last Sunday of the snapshot: the custom period must fall inside them. */
  min: string;
  max: string;
}

const ENV_OPTIONS: { id: Env; label: string }[] = [
  { id: "production", label: "Production" },
  { id: "stage", label: "Stage" },
];

/** Journey filters. Every change updates the URL; a change of filters closes the opened row. */
export function JourneyFilters({ env, period, source, cur, prev, min, max }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [customOpen, setCustomOpen] = useState(period === "custom");
  const [from, setFrom] = useState(cur.start);
  const [to, setTo] = useState(cur.end);
  const [formError, setFormError] = useState<string | null>(null);
  const ids = useId();

  const go = (next: { env: Env; period: JourneyPeriodId; source: SourceFilter; from?: string; to?: string }) => {
    // Keep a client filter (?client=, set by links from the Client Profile) across filter changes.
    const client = new URLSearchParams(window.location.search).get("client");
    startTransition(() => router.push(`${pathname}${journeyQuery({ ...next, client })}`, { scroll: false }));
  };

  const custom = period === "custom" ? { from: cur.start, to: cur.end } : {};

  const applyCustom = (e: FormEvent) => {
    e.preventDefault();
    if (!from || !to) return setFormError("Pick both dates.");
    if (from > to) return setFormError("The start date must be on or before the end date.");
    if (to < min || from > max) return setFormError(`Pick dates between ${formatRange({ start: min, end: max })}.`);
    setFormError(null);
    go({ env, period: "custom", source, from, to });
  };

  return (
    <div className={s.filterBar} aria-busy={pending}>
      <div className={s.filterInner}>
        <div role="group" aria-labelledby={`${ids}-env`} className={s.group}>
          <span id={`${ids}-env`} className={s.groupLabel}>
            Environment
          </span>
          <div className={s.seg}>
            {ENV_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`pp-btn ${s.segBtn} ${s.segBtnWide}`}
                aria-pressed={env === o.id}
                onClick={() => env !== o.id && go({ env: o.id, period, source, ...custom })}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div role="group" aria-labelledby={`${ids}-period`} className={s.group}>
          <span id={`${ids}-period`} className={s.groupLabel}>
            Period
          </span>
          <div className={s.seg}>
            {JOURNEY_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`pp-btn ${s.segBtn}`}
                aria-pressed={period === p.id && !customOpen}
                onClick={() => {
                  setCustomOpen(false);
                  setFormError(null);
                  if (period !== p.id) go({ env, period: p.id, source });
                }}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              className={`pp-btn ${s.segBtn}`}
              aria-pressed={period === "custom" || customOpen}
              aria-expanded={customOpen}
              aria-controls={`${ids}-custom`}
              onClick={() => setCustomOpen(true)}
            >
              Custom
            </button>
          </div>
          <span className={s.rangeText} aria-live="polite">
            <strong>{formatRange(cur)}</strong>
            {prev ? `, compared with ${formatRange(prev)}` : ", no earlier weeks to compare with"}
          </span>
        </div>

        <div role="group" aria-labelledby={`${ids}-source`} className={s.group}>
          <span id={`${ids}-source`} className={s.groupLabel}>
            Data source
          </span>
          <InfoTip label="What SDK + API and API only mean">
            <SourceNote />
          </InfoTip>
          <div className={s.seg}>
            {SOURCE_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`pp-btn ${s.segBtn}`}
                aria-pressed={source === o.id}
                onClick={() => source !== o.id && go({ env, period, source: o.id, ...custom })}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {customOpen && (
          <form id={`${ids}-custom`} className={s.customForm} onSubmit={applyCustom} aria-label="Custom period" noValidate>
            <label className={s.field}>
              From
              <input className={`pp-focus ${s.dateInput}`} type="date" value={from} min={min} max={max} onChange={(e) => setFrom(e.target.value)} required />
            </label>
            <label className={s.field}>
              To
              <input className={`pp-focus ${s.dateInput}`} type="date" value={to} min={min} max={max} onChange={(e) => setTo(e.target.value)} required />
            </label>
            <button type="submit" className={`pp-btn ${s.segBtn}`} style={{ border: "1px solid var(--pp-border-strong)" }}>
              Apply
            </button>
            <span className={s.rangeText}>Periods use whole weeks, Monday to Sunday.</span>
            {formError && (
              <span role="alert" className={s.formError}>
                {formError}
              </span>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
