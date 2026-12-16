"use client";

import { serviceText } from "@/config/services";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadCodeDetail } from "@/app/failures/actions";
import { CATEGORY_BY_ID, ML_DETAIL_NOTES } from "@/config/error-categories";
import { AlertIcon, RetryIcon } from "@/components/pulse/icons";
import type { CodeDetail, ErrorLogRow } from "@/lib/data/failures-types";
import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { daysInRange, formatDay, formatRange } from "@/lib/dates";
import { categoryLabel, codeAndReason, fmtInt, fmtPct, PATTERN_LABEL } from "@/lib/failures/format";
import { TrendChart } from "./TrendChart";
import s from "@/components/pulse/pulse.module.css";
import f from "./failures.module.css";

interface Props {
  codeKey: string;
  row: ErrorLogRow | undefined;
  env: Environment;
  range: DateRange;
  service: string;
  initialDetail: CodeDetail | null;
  onClose: () => void;
}

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; detail: CodeDetail | null };

/** Side panel for one code. Full width with a visible Close button on narrow screens. */
export function DetailPanel({ codeKey, row, env, range, service, initialDetail, onClose }: Props) {
  const [state, setState] = useState<State>(
    initialDetail && initialDetail.key === codeKey ? { kind: "ready", detail: initialDetail } : { kind: "loading" },
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<Element | null>(null);

  const load = useCallback(() => {
    setState({ kind: "loading" });
    loadCodeDetail(env, range.start, range.end, service, codeKey)
      .then((detail) => setState({ kind: "ready", detail }))
      .catch((err) => {
        console.error("Failures detail failed", err);
        setState({ kind: "error" });
      });
  }, [env, range.start, range.end, service, codeKey]);

  useEffect(() => {
    if (initialDetail && initialDetail.key === codeKey) {
      setState({ kind: "ready", detail: initialDetail });
      return;
    }
    load();
  }, [codeKey, initialDetail, load]);

  // Focus management: focus Close on open, keep Tab inside, Esc closes, focus returns on close.
  useEffect(() => {
    returnFocus.current = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab" && panelRef.current) {
        const items = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], summary, [tabindex]:not([tabindex="-1"])',
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (returnFocus.current instanceof HTMLElement) returnFocus.current.focus();
    };
  }, [onClose]);

  const detail = state.kind === "ready" ? state.detail : null;
  const title = detail ? codeAndReason(detail.code, detail.reason) : row ? codeAndReason(row.code, row.reason) : codeKey;
  const category = detail?.category ?? row?.category;
  const days = daysInRange(range);
  const total = detail ? detail.daily.reduce((n, d) => n + d.count, 0) : 0;

  return (
    <div className={f.overlay} onClick={onClose}>
      <div
        ref={panelRef}
        className={f.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={f.panelHead}>
          <div>
            <p className={f.panelKicker}>Code detail, {formatRange(range)}</p>
            <h2 id="detail-title" className={f.panelTitle}>
              {title}
            </h2>
          </div>
          <button ref={closeRef} type="button" className={`pp-btn ${s.secondary} ${f.closeBtn}`} onClick={onClose}>
            Close
          </button>
        </div>

        {category && (
          <dl className={f.facts}>
            <div>
              <dt>Category (proposed)</dt>
              <dd>{categoryLabel(category)}</dd>
            </div>
            <div>
              <dt>Who can fix it</dt>
              <dd>{CATEGORY_BY_ID[category].whoCanFix}</dd>
            </div>
            {row && (
              <div>
                <dt>Client pattern</dt>
                <dd>{PATTERN_LABEL[row.pattern]}</dd>
              </div>
            )}
          </dl>
        )}

        {state.kind === "loading" && (
          <div aria-busy="true" className={f.panelBody}>
            <span className="pp-skel" style={{ width: "100%", height: 160, borderRadius: 12 }} />
            <span className="pp-skel" style={{ width: "70%", height: 14 }} />
            <span className="pp-skel" style={{ width: "55%", height: 14 }} />
            <span className="pp-sr-only" role="status">
              Loading code detail
            </span>
          </div>
        )}

        {state.kind === "error" && (
          <div role="alert" className={f.panelMessage}>
            <AlertIcon className={f.icon20} />
            <div>
              <p className={f.panelMessageTitle}>We couldn&rsquo;t load this code&rsquo;s detail</p>
              <p className={s.muted}>The rest of the page is not affected. Please try again.</p>
              <button type="button" className={`pp-btn ${s.primary}`} onClick={load}>
                <RetryIcon className={s.icon16} />
                Try again
              </button>
            </div>
          </div>
        )}

        {state.kind === "ready" && (!detail || total === 0) && (
          <div role="status" className={f.panelMessage}>
            <div>
              <p className={f.panelMessageTitle}>No failures with this code in the selected period</p>
              <p className={s.muted}>Try a wider date range, or clear the service filter.</p>
            </div>
          </div>
        )}

        {state.kind === "ready" && detail && total > 0 && (
          <div className={f.panelBody}>
            {detail.note && <p className={f.note}>{detail.note}</p>}

            <MlNotes detail={detail} />

            {row && row.sameDayRiseDays.length > 0 && (
              <section aria-labelledby="rise-h">
                <h3 id="rise-h" className={f.h3}>
                  Days when many clients rose together
                </h3>
                <p className={f.small}>{row.sameDayRiseDays.map((d) => formatDay(d)).join(", ")}</p>
              </section>
            )}

            <TrendChart daily={detail.daily} periodDays={days} />

            <section aria-labelledby="clients-h">
              <h3 id="clients-h" className={f.h3}>
                Clients ({fmtInt(detail.clients.length)})
              </h3>
              <table className={f.miniTable}>
                <thead>
                  <tr>
                    <th scope="col">Client</th>
                    <th scope="col" className={f.num}>
                      Count
                    </th>
                    <th scope="col" className={f.num}>
                      Share of this code
                    </th>
                    <th scope="col" className={f.num}>
                      Client rate
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {detail.clients.map((c) => (
                    <tr key={c.client}>
                      <td>{c.client || "(no client name)"}</td>
                      <td className={f.num}>{fmtInt(c.count)}</td>
                      <td className={f.num}>{fmtPct(c.share)}</td>
                      <td className={f.num}>{fmtPct(c.clientRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section aria-labelledby="services-h">
              <h3 id="services-h" className={f.h3}>
                Services ({fmtInt(detail.services.length)})
              </h3>
              <table className={f.miniTable}>
                <thead>
                  <tr>
                    <th scope="col">Service</th>
                    <th scope="col" className={f.num}>
                      Count
                    </th>
                    <th scope="col" className={f.num}>
                      Share of this code
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {detail.services.map((sv) => (
                    <tr key={sv.service}>
                      <td>{serviceText(sv.service)}</td>
                      <td className={f.num}>{fmtInt(sv.count)}</td>
                      <td className={f.num}>{fmtPct(sv.share)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

/** ML code notes with live counts and the stored values, exactly as stored. */
function MlNotes({ detail }: { detail: CodeDetail }) {
  if (detail.mlDetail.length === 0) return null;
  const byCode = new Map<string, { service: string; total: number; values: { value: string | null; count: number }[] }>();
  for (const m of detail.mlDetail) {
    const k = `${m.mlCode}|${m.service}`;
    const g = byCode.get(k) ?? { service: m.service, total: 0, values: [] };
    g.total += m.count;
    g.values.push({ value: m.mlValue, count: m.count });
    byCode.set(k, g);
  }
  return (
    <section aria-labelledby="ml-h" className={f.note}>
      <h3 id="ml-h" className={f.h3}>
        What ml_errors stores for these rows
      </h3>
      <ul className={f.mlList}>
        {[...byCode].map(([k, g]) => {
          const code = k.split("|")[0];
          const note = ML_DETAIL_NOTES[code];
          return (
            <li key={k}>
              <strong>{note.label}</strong> in {serviceText(g.service)}: {fmtInt(g.total)} rows.{" "}
              <span className={f.small}>
                {note.valueLabel}:{" "}
                {g.values
                  .sort((a, b) => b.count - a.count)
                  .map((v) => `${v.value ?? "(none stored)"} (${fmtInt(v.count)} rows)`)
                  .join(", ")}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
