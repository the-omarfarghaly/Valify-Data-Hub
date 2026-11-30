"use client";

import { useId, useMemo, useState, type KeyboardEvent } from "react";
import type { ClientErrorRow } from "@/lib/data/failures-types";
import { downloadCsv, toCsv } from "@/lib/failures/csv";
import { categoryLabel, codeAndReason, fmtInt, fmtPct, fmtRatio, type DefinitionKey } from "@/lib/failures/format";
import { ColumnHead, DefinitionLine } from "./Definition";
import s from "@/components/pulse/pulse.module.css";
import f from "./failures.module.css";

interface Props {
  rows: ClientErrorRow[];
  clients: string[];
  client: string | null;
  onClient: (c: string | null) => void;
  fileBase: string;
  periodLine: string;
}

const LABELS: Partial<Record<DefinitionKey, string>> = {
  clientRate: "Client rate",
  overallRate: "Overall rate",
  ratio: "Ratio",
  count: "Count",
};

const csvRow = (r: ClientErrorRow) => [
  r.client,
  r.code ?? "",
  r.reason,
  categoryLabel(r.category),
  r.count,
  fmtPct(r.clientRate),
  fmtPct(r.overallRate),
  r.ratio === null ? "" : r.ratio.toFixed(2),
  r.higherThanOthers ? "Higher than other clients" : "",
];
const CSV_HEADER = ["Client", "Code", "Reason", "Category", "Count", "Client rate", "Overall rate", "Ratio", "Label"];

export function ClientsTab({ rows, clients, client, onClient, fileBase, periodLine }: Props) {
  const higher = useMemo(() => rows.filter((r) => r.higherThanOthers), [rows]);
  const picked = useMemo(
    () => (client ? rows.filter((r) => r.client === client).sort((a, b) => b.count - a.count) : []),
    [rows, client],
  );
  const pickedKnown = client !== null && clients.includes(client);

  return (
    <div className={s.stack}>
      <ClientTable
        title="Clients with a higher rate than others"
        id="higher"
        rows={higher}
        showClient
        empty="No client has a higher rate than others for any code in this period."
        onExport={() =>
          downloadCsv(`${fileBase}_clients_higher_rate.csv`, toCsv(CSV_HEADER, higher.map(csvRow), `Clients with a higher rate than others: ${periodLine}`))
        }
      />

      <section aria-labelledby="pick-h" className={s.tableCard}>
        <div className={f.tableHead}>
          <h2 id="pick-h" className={f.h2}>
            One client&rsquo;s error log
          </h2>
        </div>
        <div className={f.pickerWrap}>
          <ClientPicker clients={clients} value={client} onChange={onClient} />
        </div>
        {client && !pickedKnown && (
          <p className={f.tableEmpty} role="status">
            {client} has no failures in this period. Try a wider date range.
          </p>
        )}
      </section>

      {client && pickedKnown && (
        <ClientTable
          title={`Error log for ${client}`}
          id="picked"
          rows={picked}
          showClient={false}
          empty={`${client} has no failures in this category in this period.`}
          onExport={() =>
            downloadCsv(`${fileBase}_client_${client.replace(/[^\w-]+/g, "_")}.csv`, toCsv(CSV_HEADER, picked.map(csvRow), `Error log for ${client}: ${periodLine}`))
          }
        />
      )}
    </div>
  );
}

function ClientTable({
  title,
  id,
  rows,
  showClient,
  empty,
  onExport,
}: {
  title: string;
  id: string;
  rows: ClientErrorRow[];
  showClient: boolean;
  empty: string;
  onExport: () => void;
}) {
  const [def, setDef] = useState<DefinitionKey | null>(null);
  const toggle = (d: DefinitionKey) => setDef((cur) => (cur === d ? null : d));
  return (
    <section aria-labelledby={`${id}-h`} className={s.tableCard}>
      <div className={f.tableHead}>
        <h2 id={`${id}-h`} className={f.h2}>
          {title}
        </h2>
        <button type="button" className={`pp-btn ${s.secondary} ${f.smallBtn}`} onClick={onExport} disabled={rows.length === 0}>
          Export CSV
        </button>
      </div>
      <p className={f.rateDef}>
        Client rate: failures with this code divided by the client&rsquo;s transactions in the services where the code occurred.
      </p>
      <DefinitionLine def={def} label={def ? LABELS[def] ?? "" : ""} onClose={() => setDef(null)} />
      {rows.length === 0 ? (
        <p className={f.tableEmpty} role="status">
          {empty}
        </p>
      ) : (
        <div className={`pp-focus ${s.scroll}`} tabIndex={0} role="region" aria-label={`${title} table, scrolls sideways`}>
          <table className={`${s.table} ${f.table}`}>
            <caption className="pp-sr-only">{title}</caption>
            <thead>
              <tr>
                {showClient && (
                  <th scope="col" className={`${s.th} ${s.thEdge}`} style={{ textAlign: "left" }}>
                    Client
                  </th>
                )}
                <th scope="col" className={`${s.th} ${showClient ? "" : s.thEdge}`} style={{ textAlign: "left" }}>
                  Code and reason
                </th>
                {!showClient && (
                  <th scope="col" className={s.th} style={{ textAlign: "left" }}>
                    Category
                  </th>
                )}
                <ColumnHead className={s.th} label="Client rate" def="clientRate" align="right" active={def === "clientRate"} onToggle={toggle} />
                <ColumnHead className={s.th} label="Overall rate" def="overallRate" align="right" active={def === "overallRate"} onToggle={toggle} />
                <ColumnHead className={s.th} label="Ratio" def="ratio" align="right" active={def === "ratio"} onToggle={toggle} />
                <ColumnHead className={`${s.th} ${showClient ? s.thEdge : ""}`} label="Count" def="count" align="right" active={def === "count"} onToggle={toggle} />
                {!showClient && (
                  <th scope="col" className={`${s.th} ${s.thEdge}`} style={{ textAlign: "left" }}>
                    Compared with other clients
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.client}|${r.key}`} className={`pp-row ${s.row}`}>
                  {showClient && (
                    <th scope="row" className={`${s.td} ${s.tdEdge} ${s.bold}`} style={{ textAlign: "left" }}>
                      {r.client || "(no client name)"}
                    </th>
                  )}
                  <td className={`${s.td} ${showClient ? "" : s.tdEdge}`}>{codeAndReason(r.code, r.reason)}</td>
                  {!showClient && <td className={s.td}>{categoryLabel(r.category)}</td>}
                  <td className={`${s.td} ${s.right} ${s.bold}`}>{fmtPct(r.clientRate)}</td>
                  <td className={`${s.td} ${s.right}`}>{fmtPct(r.overallRate)}</td>
                  <td className={`${s.td} ${s.right}`}>{fmtRatio(r.ratio)}</td>
                  <td className={`${s.td} ${s.right} ${showClient ? s.tdEdge : ""}`}>{fmtInt(r.count)}</td>
                  {!showClient && (
                    <td className={`${s.td} ${s.tdEdge}`}>
                      {r.higherThanOthers ? <span className={f.higherTag}>Higher than other clients</span> : <span className={s.sub}>Not higher</span>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Searchable client picker (ARIA combobox with a list box). Keyboard: arrows, Enter, Escape. */
function ClientPicker({ clients, value, onChange }: { clients: string[]; value: string | null; onChange: (c: string | null) => void }) {
  const [text, setText] = useState(value ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const matches = useMemo(() => {
    const q = text.trim().toLowerCase();
    return (q ? clients.filter((c) => c.toLowerCase().includes(q)) : clients).slice(0, 50);
  }, [clients, text]);

  const choose = (c: string) => {
    setText(c);
    setOpen(false);
    onChange(c);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, matches.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && open && matches[active]) {
      e.preventDefault();
      choose(matches[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className={f.picker}>
      <label htmlFor={`${id}-input`} className={f.pickerLabel}>
        Client ({fmtInt(clients.length)} with failures in this period)
      </label>
      <div className={f.pickerRow}>
        <input
          id={`${id}-input`}
          className={`pp-focus ${f.pickerInput}`}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${id}-opt-${active}` : undefined}
          placeholder="Type a client name"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKey}
        />
        {value && (
          <button
            type="button"
            className={`pp-btn ${s.secondary} ${f.smallBtn}`}
            onClick={() => {
              setText("");
              onChange(null);
            }}
          >
            Clear client
          </button>
        )}
      </div>
      {open && (
        <ul id={`${id}-list`} role="listbox" className={f.listbox} aria-label="Clients">
          {matches.length === 0 && <li className={f.noMatch}>No client matches &ldquo;{text}&rdquo;</li>}
          {matches.map((c, i) => (
            <li
              key={c}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={`${f.option} ${i === active ? f.optionActive : ""}`}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(c);
              }}
            >
              {c || "(no client name)"}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
