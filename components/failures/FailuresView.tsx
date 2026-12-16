"use client";

import { serviceText } from "@/config/services";
import { useCallback, useMemo, useState } from "react";
import { CATEGORY_BY_ID, NO_CODE_SERVICES, type CategoryId } from "@/config/error-categories";
import { InfoIcon, StatusIcon } from "@/components/pulse/icons";
import type {
  CategorySummary,
  ChangeStatus,
  ClientErrorLog,
  CodeDetail,
  ErrorLog,
  FailureSummary,
} from "@/lib/data/failures-types";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { daysInRange, formatRange } from "@/lib/dates";
import { categoryLabel, fmtInt, fmtPct, rateChangeText, STATUS_ICON, STATUS_WORD } from "@/lib/failures/format";
import { writeViewToUrl, type FailuresTab, type FailuresView as View } from "@/lib/failures/url";
import { LabelWithDefinition } from "./Definition";
import { DetailPanel } from "./DetailPanel";
import { ErrorLogTable } from "./ErrorLogTable";
import { ClientsTab } from "./ClientsTab";
import s from "@/components/pulse/pulse.module.css";
import f from "./failures.module.css";

interface Props {
  env: Environment;
  range: DateRange;
  service: string;
  initial: View;
  summary: FailureSummary;
  errorLog: ErrorLog;
  clientLog: ClientErrorLog;
  initialDetail: CodeDetail | null;
  noCodeTop: { service: string; share: number } | null;
}

/** Tile order (approved 2026-11-30): groups that point to a team first. */
const HAS_REASON: CategoryId[] = ["valify_platform", "provider", "client_integration", "user_input", "decline"];
const NO_REASON: CategoryId[] = ["owner_not_confirmed", "no_code", "unmapped"];

export function FailuresView({ env, range, service, initial, summary, errorLog, clientLog, initialDetail, noCodeTop }: Props) {
  const [category, setCategory] = useState<CategoryId | null>(initial.category);
  const [tab, setTab] = useState<FailuresTab>(initial.tab);
  const [code, setCode] = useState<string | null>(initial.code);
  const [client, setClient] = useState<string | null>(initial.client);
  const days = daysInRange(range);
  const noCompare = summary.transactions.previous === 0;

  const update = (next: Partial<{ category: CategoryId | null; tab: FailuresTab; code: string | null; client: string | null }>) => {
    const v = { category, tab, code, client, ...next };
    if ("category" in next) setCategory(v.category);
    if ("tab" in next) setTab(v.tab);
    if ("code" in next) setCode(v.code);
    if ("client" in next) setClient(v.client);
    writeViewToUrl(v);
  };
  const closePanel = useCallback(() => {
    setCode(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("code");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const byCat = useMemo(() => new Map(summary.categories.map((c) => [c.category, c])), [summary.categories]);
  const logRows = useMemo(
    () => (category ? errorLog.rows.filter((r) => r.category === category) : errorLog.rows),
    [errorLog.rows, category],
  );
  const clientRows = useMemo(
    () => (category ? clientLog.rows.filter((r) => r.category === category) : clientLog.rows),
    [clientLog.rows, category],
  );
  const fileBase = `failures_${env}_${range.start}_to_${range.end}${service ? `_${service}` : ""}${category ? `_${category}` : ""}`;
  const periodLine = `${env === "production" ? "Production" : "Stage"}, ${formatRange(range)}${service ? `, service ${service}` : ""}${
    category ? `, category ${categoryLabel(category)}` : ""
  }`;
  const panelRow = code ? errorLog.rows.find((r) => r.key === code) : undefined;

  return (
    <div className={`${s.stack} ${f.root}`}>
      {noCompare && (
        <div role="status" className={s.banner}>
          <InfoIcon className={s.icon18} />
          <div className={s.bannerBody}>
            <strong>Nothing to compare with</strong>
            <span>
              There were no transactions in the previous {days} days{service ? ` for ${service}` : ""}. You can see counts and shares,
              but not whether a rate got worse or better. Pick a later period to see changes.
            </span>
          </div>
        </div>
      )}

      {service && NO_CODE_SERVICES[service] && (
        <div role="note" className={s.banner}>
          <InfoIcon className={s.icon18} />
          <div className={s.bannerBody}>
            <strong>Error codes do not explain {serviceText(service)}</strong>
            <span>{NO_CODE_SERVICES[service]}</span>
          </div>
        </div>
      )}

      <section aria-label="Totals" className={f.kpiRow}>
        <div className={f.kpi}>
          <LabelWithDefinition label="Failed transactions" def="failedTransactions" />
          <span className={f.kpiValue}>{fmtInt(summary.failures.current.count)}</span>
          <span className={f.kpiSub}>
            count, {formatRange(range)}. {fmtPct(summary.failures.current.rate)} of {fmtInt(summary.transactions.current)} transactions
          </span>
          <ChangeLine status={summary.failures.change} pct={summary.failures.rateChangePct} days={days} />
        </div>
        <div className={f.kpi}>
          <LabelWithDefinition label="Failures with a reason" def="withReason" />
          <span className={f.kpiValue}>{fmtPct(summary.withReasonShare.current)}</span>
          <span className={f.kpiSub}>
            of failed transactions, {formatRange(range)}. Previous {days} days: {fmtPct(summary.withReasonShare.previous)}
          </span>
        </div>
      </section>

      <section aria-labelledby="cat-h" className={f.catSection}>
        <div className={f.catHead}>
          <h2 id="cat-h" className={f.h2}>
            Proposed categories
          </h2>
          <span className={f.badge}>Not signed off. The mapping lives in one file.</span>
        </div>
        <p className={f.small}>Select a category to filter the page.</p>
        <TileGroup
          title="Has a reason"
          ids={HAS_REASON}
          byCat={byCat}
          selected={category}
          days={days}
          noCodeTop={noCodeTop}
          onSelect={(c) => update({ category: category === c ? null : c })}
        />
        <TileGroup
          title="No reason or not assigned"
          ids={NO_REASON}
          byCat={byCat}
          selected={category}
          days={days}
          noCodeTop={noCodeTop}
          onSelect={(c) => update({ category: category === c ? null : c })}
        />
      </section>

      {category && (
        <div className={f.filterLine} role="status">
          <span>
            Filtered by: <strong>{categoryLabel(category)}</strong>
          </span>
          <button type="button" className={`pp-btn ${s.secondary} ${f.smallBtn}`} onClick={() => update({ category: null })}>
            Clear filter
          </button>
        </div>
      )}

      <div role="tablist" aria-label="Error log views" className={f.tabs}>
        {(
          [
            ["all", "All clients"],
            ["clients", "By client"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            id={`tab-${id}`}
            role="tab"
            type="button"
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            className={`pp-btn ${f.tab}`}
            onClick={() => update({ tab: id })}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                const next: FailuresTab = tab === "all" ? "clients" : "all";
                update({ tab: next });
                document.getElementById(`tab-${next}`)?.focus();
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "all" ? (
        <div id="panel-all" role="tabpanel" aria-labelledby="tab-all" className={f.tabPanel}>
          <ErrorLogTable
            rows={logRows}
            totalFailures={errorLog.totalFailures}
            category={category}
            days={days}
            fileBase={fileBase}
            periodLine={periodLine}
            onOpen={(key) => update({ code: key })}
          />
        </div>
      ) : (
        <div id="panel-clients" role="tabpanel" aria-labelledby="tab-clients" className={f.tabPanel}>
          <ClientsTab
            rows={clientRows}
            clients={clientLog.clients}
            client={client}
            onClient={(c) => update({ client: c })}
            fileBase={fileBase}
            periodLine={periodLine}
          />
        </div>
      )}

      <Footnote />

      {code && (
        <DetailPanel
          codeKey={code}
          row={panelRow}
          env={env}
          range={range}
          service={service}
          initialDetail={initialDetail}
          onClose={closePanel}
        />
      )}
    </div>
  );
}

function ChangeLine({ status, pct, days }: { status: ChangeStatus; pct: number | null; days: number }) {
  const icon = STATUS_ICON[status];
  return (
    <span className={f.change}>
      <span className={`${s.pill} ${s[`st-${icon}`]} ${icon === "none" ? s.pillDashed : ""}`}>
        <StatusIcon status={icon} className={s.icon14} strokeWidth={1.9} />
        {STATUS_WORD[status]}
      </span>
      <span className={f.changeText}>{rateChangeText(status, pct, days)}</span>
    </span>
  );
}

function TileGroup({
  title,
  ids,
  byCat,
  selected,
  days,
  noCodeTop,
  onSelect,
}: {
  title: string;
  ids: CategoryId[];
  byCat: Map<CategoryId, CategorySummary>;
  selected: CategoryId | null;
  days: number;
  noCodeTop: { service: string; share: number } | null;
  onSelect: (c: CategoryId) => void;
}) {
  return (
    <div className={f.tileGroup}>
      <h3 className={f.groupTitle}>{title}</h3>
      <div className={f.tiles}>
        {ids.map((id) => {
          const c = byCat.get(id)!;
          const isSel = selected === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isSel}
              className={`pp-btn ${f.tile} ${isSel ? f.tileSelected : ""}`}
              onClick={() => onSelect(id)}
            >
              <span className={f.tileTop}>
                <span className={f.tileLabel}>{CATEGORY_BY_ID[id].label}</span>
                {isSel && <span className={f.selectedTag}>Selected</span>}
              </span>
              <span className={f.tileCount}>{fmtInt(c.current.count)}</span>
              <span className={f.tileSub}>{fmtPct(c.share)} of failures</span>
              {id === "no_code" && noCodeTop && c.current.count > 0 && (
                <span className={f.tileSub}>
                  Mostly {serviceText(noCodeTop.service)} ({fmtPct(noCodeTop.share)})
                </span>
              )}
              <ChangeLine status={c.change} pct={c.rateChangePct} days={days} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Footnote() {
  return (
    <p className={s.footnote}>
      <strong>A failure</strong> is a transaction with status = false. Codes are grouped by their leading digits. The categories are a
      proposal from docs/error-codes.md and are not signed off; &ldquo;Owner not confirmed&rdquo; means the record gives a reason, but
      BigQuery does not show whether Valify or a third party owns it. <strong>Rates</strong> divide failures by transactions in the
      services where the code occurred, in the selected or previous period, so a change in traffic alone does not change a rate.
      Select a row to see its daily trend, clients and services. Data comes from BigQuery, production by default, cached for 12 hours.
    </p>
  );
}
