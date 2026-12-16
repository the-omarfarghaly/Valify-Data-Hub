"use client";

import { usePathname, useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { DATA_START, type DateRange, type Environment } from "@/lib/data/service-performance-types";
import { formatRange, previousRange } from "@/lib/dates";
import { filtersToQuery, PRESETS, type PeriodId } from "@/lib/service-performance/filters";
import s from "@/components/pulse/pulse.module.css";

interface Props {
  env: Environment;
  period: PeriodId;
  range: DateRange;
  today: string;
  /** URL parameters owned by the page (such as sort or service) that must survive a filter change. */
  keepParams?: readonly string[];
  /** Extra page-specific controls, shown after Environment and Period. */
  children?: ReactNode;
}

export const ENV_OPTIONS: { id: Environment; label: string }[] = [
  { id: "production", label: "Production" },
  { id: "stage", label: "Stage" },
];

/**
 * Shared Environment and Period filters for every Pulse page. Every change updates the URL, so the
 * view can be shared as a link. Page parameters listed in `keepParams` are kept.
 */
export function Filters({ env, period, range, today, keepParams = [], children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [customOpen, setCustomOpen] = useState(period === "custom");
  const [from, setFrom] = useState(range.start);
  const [to, setTo] = useState(range.end);
  const [formError, setFormError] = useState<string | null>(null);
  const ids = useId();

  const go = (next: { env: Environment; period: PeriodId; range?: DateRange }) => {
    // Keep page parameters (for example the table sort, set client-side in the URL).
    const q = new URLSearchParams(filtersToQuery(next).replace(/^\?/, ""));
    const current = new URLSearchParams(window.location.search);
    for (const k of keepParams) {
      const v = current.get(k);
      if (v) q.set(k, v);
    }
    const qs = q.toString();
    startTransition(() => router.push(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false }));
  };

  const prev = previousRange(range);
  const prevBeforeData = prev.end < DATA_START[env];

  const applyCustom = (e: FormEvent) => {
    e.preventDefault();
    if (!from || !to) return setFormError("Pick both dates.");
    if (from > to) return setFormError("The start date must be on or before the end date.");
    if (to > today) return setFormError("The end date cannot be in the future.");
    setFormError(null);
    go({ env, period: "custom", range: { start: from, end: to } });
  };

  return (
    <div className={s.filterBar}>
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
                onClick={() => env !== o.id && go({ env: o.id, period, range })}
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
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`pp-btn ${s.segBtn}`}
                aria-pressed={period === p.id && !customOpen}
                onClick={() => {
                  setCustomOpen(false);
                  setFormError(null);
                  if (period !== p.id) go({ env, period: p.id });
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
            <strong>{formatRange(range)}</strong>, compared with {formatRange(prev)}
            {prevBeforeData ? " (no data yet)" : ""}
          </span>
        </div>

        {children}

        {customOpen && (
          <form id={`${ids}-custom`} className={s.customForm} onSubmit={applyCustom} aria-label="Custom period" noValidate>
            <label className={s.field}>
              From
              <input
                className={`pp-focus ${s.dateInput}`}
                type="date"
                value={from}
                max={today}
                onChange={(e) => setFrom(e.target.value)}
                required
              />
            </label>
            <label className={s.field}>
              To
              <input
                className={`pp-focus ${s.dateInput}`}
                type="date"
                value={to}
                max={today}
                onChange={(e) => setTo(e.target.value)}
                required
              />
            </label>
            <button type="submit" className={`pp-btn ${s.segBtn}`} aria-pressed={undefined} style={{ border: "1px solid var(--pp-border-strong)" }}>
              Apply
            </button>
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
