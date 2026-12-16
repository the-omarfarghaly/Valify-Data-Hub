"use client";

import { serviceText } from "@/config/services";
import { useEffect, useMemo, useRef, useState } from "react";
import { thresholds } from "@/config/thresholds";
import { DATA_START, type Environment } from "@/lib/data/service-performance-types";
import { formatDay } from "@/lib/dates";
import type { Status, ViewModel, ViewRow } from "@/lib/service-performance/view-model";
import {
  describeSort,
  FIRST_DIR,
  SORT_LABEL,
  sortRows,
  sortToParams,
  type Sort,
  type SortKey,
} from "@/lib/service-performance/sort";
import { AlertIcon, ClockIcon, InfoIcon, StatusIcon } from "@/components/pulse/icons";
import s from "@/components/pulse/pulse.module.css";

const LABEL: Record<Status, string> = { red: "Worse", steady: "Stable", green: "Better", none: "Can’t compare" };

// Counts how many result sets this browser tab has shown. The design plays the status "pop"
// only when data is reloaded, not on the first load. Read after mount, so server and client match.
let generation = 0;

function useIsReload(): boolean {
  const [reload, setReload] = useState(false);
  useEffect(() => {
    setReload(generation++ > 0);
  }, []);
  return reload;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** The design's count-up: numbers ease from 0 to their value over 300 ms (cubic ease-out). */
function useCountUp(): number {
  const [p, setP] = useState(1);
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let start: number | null = null;
    const step = (now: number) => {
      if (start === null) start = now;
      const k = Math.min(1, (now - start) / 300);
      setP(1 - Math.pow(1 - k, 3));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    setP(0);
    raf = requestAnimationFrame(step);
    const fallback = setTimeout(() => setP(1), 700);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(fallback);
    };
  }, []);
  return p;
}

const fmtInt = (n: number) => Math.round(n).toLocaleString("en-US");
const fmtPct = (n: number) => `${n.toFixed(2)}%`;
const signed = (n: number, digits = 2) => `${n > 0 ? "+" : n < 0 ? "-" : ""}${Math.abs(n).toFixed(digits)}`;

interface ResultsViewProps {
  vm: ViewModel;
  env: Environment;
  prevEnd: string;
  initialSort: Sort;
}

export function ResultsView({ vm, env, prevEnd, initialSort }: ResultsViewProps) {
  const beforeData = prevEnd < DATA_START[env];
  const [sort, setSort] = useState<Sort>(initialSort);
  const rows = useMemo(() => sortRows(vm.rows, sort), [vm.rows, sort]);

  const onSort = (key: SortKey) => {
    const next: Sort =
      sort.key === key ? { key, dir: sort.dir === "asc" ? "desc" : "asc" } : { key, dir: FIRST_DIR[key] };
    setSort(next);
    // Keep the sort in the URL without a server round trip, so the sorted view can be shared.
    const url = new URL(window.location.href);
    url.searchParams.delete("sort");
    url.searchParams.delete("dir");
    for (const [k, v] of Object.entries(sortToParams(next))) url.searchParams.set(k, v);
    window.history.replaceState(window.history.state, "", url);
  };

  const th = (key: SortKey, align: "left" | "right", edge = false) => {
    const active = sort.key === key;
    return (
      <th
        scope="col"
        aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
        className={`${s.th} ${edge ? s.thEdge : ""} ${align === "right" ? s.right : ""}`}
      >
        <button
          type="button"
          className={`pp-btn ${s.sortBtn} ${active ? s.sortActive : ""}`}
          onClick={() => onSort(key)}
        >
          {SORT_LABEL[key]}
          <SortIcon state={active ? sort.dir : null} />
        </button>
      </th>
    );
  };
  const p = useCountUp();
  const reduced = useReducedMotion();
  const isReload = useIsReload();

  const summaryKeys: Status[] = vm.noCompare ? ["none"] : ["red", "steady", "green"];
  if (!vm.noCompare && vm.counts.none > 0) summaryKeys.push("none");

  return (
    <div className={s.stack}>
      {vm.noCompare && (
        <div role="status" className={s.banner}>
          <InfoIcon className={s.icon18} />
          <div className={s.bannerBody}>
            <strong>Nothing to compare with</strong>
            <span>
              {beforeData
                ? `Our data starts on ${formatDay(DATA_START[env])}, so there is no earlier period.`
                : "There were no calls in the earlier period."}{" "}
              You can see calls and success rate, but not whether a service got worse or better. Pick a later period to
              see changes.
            </span>
          </div>
        </div>
      )}

      <section aria-label="Status summary" className={s.summary}>
        {summaryKeys.map((k) => (
          <div key={k} className={s.card}>
            <span className={`${s.cardIcon} ${s[`st-${k}`]}`}>
              <StatusIcon status={k} className={s.icon20} />
            </span>
            <div className={s.cardText}>
              <span className={s.cardCount}>{Math.round(vm.counts[k] * p)}</span>
              <span className={s.cardSub}>
                <strong style={{ color: `var(--st-${k}-fg)` }}>{LABEL[k]}</strong>{" "}
                of {vm.total} services
              </span>
            </div>
          </div>
        ))}
      </section>

      <p className="pp-sr-only" aria-live="polite">
        Sorted by {describeSort(sort)}
      </p>

      <section aria-label="Services" className={s.tableCard}>
        <div className={`pp-focus ${s.scroll}`} tabIndex={0} role="region" aria-label="Services table, scrolls sideways">
          <table className={s.table}>
            <caption className="pp-sr-only">Services, sorted by {describeSort(sort)}</caption>
            <thead>
              <tr>
                {th("service", "left", true)}
                {th("calls", "right")}
                {th("rate", "right")}
                {th("rateChange", "right")}
                <th scope="col" className={s.th} title="Will show if failures come from our system or from what users sent. Not ready yet.">
                  Cause
                </th>
                {th("status", "left", true)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <Row key={r.service} r={r} i={i} p={p} pop={isReload && !reduced} />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className={s.footnote}>
        <strong>Success rate</strong> is the share of calls that succeeded. <strong>Success rate change</strong> is the
        difference, in percentage points, from the previous period of the same length. <strong>Worse</strong> means down {thresholds.successRatePts.red} points
        or more. <strong>Better</strong> means up {thresholds.successRatePts.green} points or more. <strong>Stable</strong>{" "}
        means anything in between. <strong>Can&rsquo;t compare</strong> means there was no earlier data, or fewer than{" "}
        {thresholds.minCallsToCompare} calls in one of the two periods. Under <strong>Calls</strong>, the change in calls from the previous period is shown, and a drop of{" "}
        {thresholds.volumeChangePct.drop}% or more, or a rise of {thresholds.volumeChangePct.rise}% or more, is flagged.
        Services with no calls in this period are not shown. Select a column heading to sort.
      </p>
    </div>
  );
}

function Row({ r, i, p, pop }: { r: ViewRow; i: number; p: number; pop: boolean }) {
  const delay = Math.min(i * 25, 300);
  const hasD = r.deltaPts !== null;
  const changeClass = r.status === "red" ? s["fg-red"] : r.status === "green" ? s["fg-green"] : s["fg-steady"];
  const arrow = hasD ? (r.deltaPts! > 0.005 ? "▲ " : r.deltaPts! < -0.005 ? "▼ " : "") : "";

  return (
    <tr className={`pp-row ${s.row}`} style={{ animationName: "pp-in-a", animationDelay: `${delay}ms` }}>
      <th scope="row" className={`${s.td} ${s.tdEdge} ${s.service}`} style={{ textAlign: "left" }}>
        {serviceText(r.service)}
      </th>
      <td className={`${s.td} ${s.right}`}>
        <div className={s.cellStack}>
          <span>{fmtInt(r.calls * p)}</span>
          <VolumeChange r={r} />
        </div>
      </td>
      <td className={`${s.td} ${s.right} ${s.bold}`}>{fmtPct(r.rate * p)}</td>
      <td className={`${s.td} ${s.right}`}>
        <div className={s.cellStack}>
          <span className={`${s.bold} ${changeClass}`}>
            {hasD ? `${arrow}${signed(r.deltaPts!)} points` : "Not comparable"}
          </span>
          <span className={s.sub}>{r.prevRate !== null ? `Previous: ${fmtPct(r.prevRate)}` : "No earlier data"}</span>
        </div>
      </td>
      <td className={s.td}>
        <span className={s.soon}>
          <ClockIcon className={s.icon14} />
          Coming soon
        </span>
      </td>
      <td className={`${s.td} ${s.tdEdge}`}>
        <div className={s.cellStackLeft}>
          <span
            className={`${s.pill} ${s[`st-${r.status}`]} ${r.status === "none" ? s.pillDashed : ""} ${s.pop}`}
            style={{ animationName: pop ? "pp-pop-a" : "none", animationDelay: `${delay}ms` }}
          >
            <StatusIcon status={r.status} className={s.icon14} strokeWidth={1.9} />
            {LABEL[r.status]}
            {r.status !== "none" && hasD && <span className={s.pillDelta}>{signed(r.deltaPts!)}</span>}
          </span>
          {r.noneReason === "too-few-calls" && (
            <span className={s.sub}>Fewer than {thresholds.minCallsToCompare} calls</span>
          )}
        </div>
      </td>
    </tr>
  );
}

function VolumeChange({ r }: { r: ViewRow }) {
  if (r.volumePct === null) return <span className={s.sub}>No earlier data</span>;
  const pct = `${signed(r.volumePct, 1)}%`;
  if (r.volumeFlag) {
    return (
      <span className={s.warn}>
        <AlertIcon className={s.icon12} />
        {r.volumeFlag === "drop" ? "Big drop" : "Big rise"} {pct}
      </span>
    );
  }
  return <span className={s.sub}>{pct} vs previous</span>;
}

/** Neutral (both arrows), ascending or descending. Decorative: aria-sort carries the state. */
function SortIcon({ state }: { state: "asc" | "desc" | null }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className={s.sortIcon} fill="currentColor">
      <path d="M6 1.5 9 5H3z" opacity={state === "desc" ? 0.25 : state === "asc" ? 1 : 0.45} />
      <path d="M6 10.5 3 7h6z" opacity={state === "asc" ? 0.25 : state === "desc" ? 1 : 0.45} />
    </svg>
  );
}
