"use client";

import { useState } from "react";
import { CATEGORY_BY_ID, type CategoryId } from "@/config/error-categories";
import { StatusIcon } from "@/components/pulse/icons";
import type { ErrorLogRow } from "@/lib/data/failures-types";
import { downloadCsv, toCsv } from "@/lib/failures/csv";
import {
  categoryLabel,
  fmtInt,
  fmtPct,
  PATTERN_LABEL,
  rateChangeText,
  STATUS_ICON,
  STATUS_WORD,
  type DefinitionKey,
} from "@/lib/failures/format";
import { ColumnHead, DefinitionLine } from "./Definition";
import s from "@/components/pulse/pulse.module.css";
import f from "./failures.module.css";

interface Props {
  rows: ErrorLogRow[];
  totalFailures: number;
  category: CategoryId | null;
  days: number;
  fileBase: string;
  periodLine: string;
  onOpen: (key: string) => void;
}

const LABELS: Record<string, string> = {
  count: "Count",
  share: "Share of failures",
  rateChange: "Rate change",
  clientsAffected: "Clients affected",
  clientPattern: "Client pattern",
};

/** Error log across all clients: one row per code or split reason, sorted by count. Adds up to the total. */
export function ErrorLogTable({ rows, totalFailures, category, days, fileBase, periodLine, onOpen }: Props) {
  const [def, setDef] = useState<DefinitionKey | null>(null);
  const toggle = (d: DefinitionKey) => setDef((cur) => (cur === d ? null : d));
  const sum = rows.reduce((n, r) => n + r.current.count, 0);

  const exportCsv = () => {
    const header = ["Code", "Reason", "Category", "Who can fix it", "Count", "Share of failures", "Rate (selected)", "Rate (previous)", "Rate change %", "Clients affected", "Top client", "Top client share", "Client pattern", "Services"];
    const data = rows.map((r) => [
      r.code ?? "",
      r.reason,
      categoryLabel(r.category),
      CATEGORY_BY_ID[r.category].whoCanFix,
      r.current.count,
      fmtPct(r.share),
      fmtPct(r.current.rate),
      fmtPct(r.previous.rate),
      r.rateChangePct ?? "",
      r.clientsAffected,
      r.topClient?.name ?? "",
      r.topClient ? fmtPct(r.topClient.share) : "",
      PATTERN_LABEL[r.pattern],
      r.services.join(" "),
    ]);
    downloadCsv(`${fileBase}_error_log.csv`, toCsv(header, data, `Failures error log: ${periodLine}`));
  };

  return (
    <section aria-labelledby="log-h" className={s.tableCard}>
      <div className={f.tableHead}>
        <h2 id="log-h" className={f.h2}>
          Error log, all clients
        </h2>
        <button type="button" className={`pp-btn ${s.secondary} ${f.smallBtn}`} onClick={exportCsv} disabled={rows.length === 0}>
          Export CSV
        </button>
      </div>
      <DefinitionLine def={def} label={def === "count" ? "Count" : def ? LABELS[def] ?? "" : ""} onClose={() => setDef(null)} />
      {rows.length === 0 ? (
        <p className={f.tableEmpty} role="status">
          No failures {category ? `in ${categoryLabel(category)} ` : ""}in this period. Try a wider date range or clear the filter.
        </p>
      ) : (
        <div className={`pp-focus ${s.scroll}`} tabIndex={0} role="region" aria-label="Error log table, scrolls sideways">
          <table className={`${s.table} ${f.table}`}>
            <caption className="pp-sr-only">Error log, sorted by count, most first. Select a code to open its detail.</caption>
            <thead>
              <tr>
                <th scope="col" className={`${s.th} ${s.thEdge}`} style={{ textAlign: "left" }}>
                  Code and reason
                </th>
                <th scope="col" className={s.th} style={{ textAlign: "left" }}>
                  Category
                </th>
                <ColumnHead className={s.th} label="Count" def="count" align="right" active={def === "count"} onToggle={toggle} />
                <ColumnHead className={s.th} label="Share of failures" def="share" align="right" active={def === "share"} onToggle={toggle} />
                <ColumnHead className={s.th} label="Rate change" def="rateChange" active={def === "rateChange"} onToggle={toggle} />
                <ColumnHead className={s.th} label="Clients affected" def="clientsAffected" align="right" active={def === "clientsAffected"} onToggle={toggle} />
                <ColumnHead className={`${s.th} ${s.thEdge}`} label="Client pattern" def="clientPattern" active={def === "clientPattern"} onToggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const icon = STATUS_ICON[r.change];
                return (
                  <tr key={r.key} className={`pp-row ${s.row} ${f.clickRow}`} onClick={() => onOpen(r.key)}>
                    <th scope="row" className={`${s.td} ${s.tdEdge} ${f.codeCell}`} style={{ textAlign: "left" }}>
                      <button
                        type="button"
                        className={`pp-btn ${f.codeBtn}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen(r.key);
                        }}
                      >
                        {r.code && <span className={f.code}>{r.code}</span>}
                        <span>{r.reason}</span>
                      </button>
                      {r.category === "unmapped" && <span className={f.unmapped}>Unmapped: new code</span>}
                    </th>
                    <td className={`${s.td} ${f.catCell}`}>
                      <span className={r.category === "owner_not_confirmed" ? f.catOnc : undefined}>{categoryLabel(r.category)}</span>
                    </td>
                    <td className={`${s.td} ${s.right} ${s.bold}`}>{fmtInt(r.current.count)}</td>
                    <td className={`${s.td} ${s.right}`}>{fmtPct(r.share)}</td>
                    <td className={`${s.td} ${f.changeCell}`}>
                      <div className={s.cellStackLeft}>
                        <span className={`${s.pill} ${s[`st-${icon}`]} ${icon === "none" ? s.pillDashed : ""}`}>
                          <StatusIcon status={icon} className={s.icon14} strokeWidth={1.9} />
                          {STATUS_WORD[r.change]}
                        </span>
                        <span className={s.sub}>{rateChangeText(r.change, r.rateChangePct, days)}</span>
                      </div>
                    </td>
                    <td className={`${s.td} ${s.right}`}>{fmtInt(r.clientsAffected)}</td>
                    <td className={`${s.td} ${s.tdEdge} ${f.patternCell}`}>
                      <div className={s.cellStackLeft}>
                        <span>{PATTERN_LABEL[r.pattern]}</span>
                        {r.topClient && r.pattern !== "only_one_client_uses_service" && (
                          <span className={s.sub}>
                            Top: {r.topClient.name || "(no client name)"} ({fmtPct(r.topClient.share)})
                          </span>
                        )}
                        {r.topClient && r.pattern === "only_one_client_uses_service" && (
                          <span className={s.sub}>{r.topClient.name || "(no client name)"}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className={`${s.td} ${s.tdEdge} ${f.totalCell}`} style={{ textAlign: "left" }}>
                  {category ? `Total, ${categoryLabel(category)}` : "Total failed transactions"}
                </th>
                <td className={s.td} />
                <td className={`${s.td} ${s.right} ${s.bold} ${f.totalCell}`}>{fmtInt(sum)}</td>
                <td className={`${s.td} ${s.right} ${f.totalCell}`}>{fmtPct(totalFailures > 0 ? sum / totalFailures : 0)}</td>
                <td className={s.td} colSpan={3}>
                  {!category && sum !== totalFailures && (
                    <span className={s.warn}>Rows add up to {fmtInt(sum)}, total is {fmtInt(totalFailures)}</span>
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}

