"use client";

import { Fragment, useState } from "react";
import { StatusIcon } from "@/components/pulse/icons";
import type { PanelData } from "@/lib/journey/page-model";
import { pct, sortRows, STATUS_LABELS, type SortKey, type Status, type TableRow } from "@/lib/journey/view";
import s from "@/components/pulse/pulse.module.css";
import { RowPanel } from "./RowPanel";
import { InfoTip } from "./InfoTip";
import { SourceNote } from "./SourceNote";
import { SourceBadge } from "./SourceBadge";
import j from "./journey.module.css";

const PILL: Record<Status, "red" | "steady" | "green" | "none"> = {
  worse: "red",
  stable: "steady",
  // One attention color (D-20): Better is a neutral pill like Stable; its icon and label carry the meaning.
  better: "steady",
  cant_compare: "none",
};
const ICON: Record<Status, "red" | "steady" | "green" | "none"> = { worse: "red", stable: "steady", better: "green", cant_compare: "none" };

const n = (x: number) => x.toLocaleString("en-US");

function signedPts(x: number): string {
  const r = Math.round(x * 10) / 10;
  if (r === 0) return "0.0 pts";
  return `${r > 0 ? "+" : "-"}${Math.abs(r).toFixed(1)} pts`;
}

const COLUMNS: { key: SortKey | null; label: string; numeric?: boolean }[] = [
  { key: "client", label: "Client and product" },
  { key: null, label: "Data source" },
  { key: "sessions", label: "Sessions", numeric: true },
  { key: "passed", label: "Passed", numeric: true },
  { key: "change", label: "Change", numeric: true },
  { key: null, label: "Stops most at" },
  { key: "status", label: "Status" },
];

interface Props {
  rows: TableRow[];
  panels: Record<string, PanelData>;
  initialOpen: string | null;
  compareLabel: string;
}

/** Level 0 client table. One row open at a time, kept in the URL as ?open=. */
export function JourneyTable({ rows, panels, initialOpen, compareLabel }: Props) {
  const [open, setOpen] = useState<string | null>(initialOpen && panels[initialOpen] ? initialOpen : null);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "status", dir: "desc" });
  const sorted = sortRows(rows, sort.key, sort.dir);

  const toggle = (id: string) => {
    const next = open === id ? null : id;
    setOpen(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("open", next);
    else url.searchParams.delete("open");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };

  const sortBy = (key: SortKey) =>
    setSort((cur) => (cur.key === key ? { key, dir: cur.dir === "desc" ? "asc" : "desc" } : { key, dir: key === "client" ? "asc" : "desc" }));

  return (
    <section className={s.tableCard} aria-labelledby="journey-table-title">
      <div className={j.tableHead}>
        <h2 id="journey-table-title" className={j.tableTitle}>
          Clients and products ({rows.length})
        </h2>
        <p className={j.quiet}>Open a row to see its service flow, where sessions stopped and why.</p>
      </div>
      <div className={s.scroll} role="region" aria-label="Clients and products table" tabIndex={0}>
        <table className={j.table}>
          <thead>
            <tr>
              {COLUMNS.map((c, i) => {
                const active = c.key !== null && sort.key === c.key;
                const ariaSort = active ? (sort.dir === "asc" ? "ascending" : "descending") : c.key ? "none" : undefined;
                return (
                  <th
                    key={c.label}
                    scope="col"
                    aria-sort={ariaSort}
                    className={`${j.th} ${c.numeric ? j.num : ""} ${i === 0 ? j.edgeL : ""} ${i === COLUMNS.length - 1 ? j.edgeR : ""}`}
                  >
                    {c.key ? (
                      <button type="button" className={`pp-focus ${s.sortBtn} ${active ? s.sortActive : ""}`} onClick={() => sortBy(c.key!)}>
                        {c.label}
                        <svg aria-hidden="true" viewBox="0 0 10 10" className={s.sortIcon}>
                          {active && sort.dir === "asc" ? <path d="M2 6.5 5 3.5 8 6.5" fill="none" stroke="currentColor" strokeWidth="1.6" /> : null}
                          {active && sort.dir === "desc" ? <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" /> : null}
                          {!active ? <path d="M3 4 5 2 7 4M3 6 5 8 7 6" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.6" /> : null}
                        </svg>
                      </button>
                    ) : (
                      <>
                        {c.label}
                        {c.label === "Data source" && (
                          <InfoTip label="What SDK + API and API only mean">
                            <SourceNote />
                          </InfoTip>
                        )}
                      </>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const isOpen = open === r.id;
              const title = `${r.clientLabel}${r.bundleLabel ? `, ${r.bundleLabel}` : ""}`;
              const panel = panels[r.id];
              return (
                <Fragment key={r.id}>
                  <tr className={`pp-row ${isOpen ? j.rowOpen : ""}`}>
                    <th scope="row" className={`${j.td} ${j.edgeL}`} style={{ fontWeight: 400 }}>
                      <button
                        type="button"
                        className={`pp-focus ${j.openBtn}`}
                        aria-expanded={isOpen}
                        aria-controls={`panel-${r.id}`}
                        onClick={() => toggle(r.id)}
                      >
                        <svg aria-hidden="true" viewBox="0 0 16 16" className={`${j.chevron} ${isOpen ? j.chevronOpen : ""}`}>
                          <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className={j.nameStack}>
                          <span className={j.clientName}>{title}</span>
                          <span className={j.product}>{r.productLabel}</span>
                          {r.prefix && <span className={j.note}>May be an early stop. Not confirmed</span>}
                        </span>
                      </button>
                    </th>
                    <td className={j.td}>
                      <SourceBadge hasApp={r.hasApp} appShare={panel?.app?.share ?? null} />
                    </td>
                    <td className={`${j.td} ${j.num}`}>{n(r.sessions)}</td>
                    <td className={`${j.td} ${j.num}`}>{pct(r.passedShare, 1)}</td>
                    <td className={`${j.td} ${j.num}`}>
                      {r.compareNote !== null || r.changePts === null ? (
                        <span className={s.sub}>{r.compareNote ?? "No earlier data"}</span>
                      ) : (
                        <span className={j.nameStack}>
                          <span className={`${j.change} ${r.status === "worse" ? j.attention : ""}`}>{signedPts(r.changePts)}</span>
                          {r.lostPasses > 0 && <span className={s.sub}>About {n(r.lostPasses)} fewer passed</span>}
                        </span>
                      )}
                    </td>
                    <td className={j.td} style={{ whiteSpace: "normal", maxWidth: 200 }}>
                      <span className={r.stopMuted ? s.sub : undefined}>{r.stopLabel}</span>
                    </td>
                    <td className={`${j.td} ${j.edgeR}`}>
                      <span
                        className={`${j.pill} ${s[`st-${PILL[r.status]}`]} ${r.status === "cant_compare" ? j.pillDashed : ""}`}
                        title={r.status === "cant_compare" ? `Fewer than 100 sessions in this period or ${compareLabel}` : undefined}
                      >
                        <StatusIcon status={ICON[r.status]} className={s.icon14} strokeWidth={1.9} />
                        {STATUS_LABELS[r.status]}
                      </span>
                    </td>
                  </tr>
                  <tr className={j.panelRow} id={`panel-${r.id}`} hidden={!isOpen}>
                    {isOpen && panel ? (
                      <td colSpan={COLUMNS.length}>
                        <RowPanel p={panel} title={title} />
                      </td>
                    ) : (
                      <td colSpan={COLUMNS.length} />
                    )}
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
