"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { InfoTip } from "@/components/journey/InfoTip";
import { clientsConfig } from "@/lib/clients/clients.config";
import { formatChange, formatCount } from "@/lib/clients/format";
import type { PortfolioClient } from "@/lib/clients/portfolio";
import { statusReason } from "@/lib/clients/signals";
import { IMPORTANCE_LABEL } from "@/lib/clients/tier";
import type { SortKey, ViewState } from "@/lib/clients/view";
import { ServicesCell } from "./ServicesCell";
import { StatusPill } from "./StatusPill";
import c from "./clients.module.css";

interface Props {
  rows: PortfolioClient[];
  view: ViewState;
  days: number;
  onSort: (key: SortKey) => void;
  hrefFor: (c: PortfolioClient) => string;
}

const SORT_LABEL: Record<SortKey, string> = { client: "Client", importance: "Importance", volume: "Volume" };

/** Client | Importance | Services | Volume | Status. A row click opens the client. */
export function ClientsTable({ rows, view, days, onSort, hrefFor }: Props) {
  const router = useRouter();

  const sortHead = (key: SortKey, right = false, note?: string) => {
    const active = view.sort === key;
    return (
      <th scope="col" className={`${c.th} ${right ? c.right : ""}`} aria-sort={active ? (view.dir === "asc" ? "ascending" : "descending") : "none"}>
        <span className={c.thInner}>
          <button type="button" className={`pp-btn pp-focus ${c.sortBtn} ${active ? c.sortActive : ""}`} onClick={() => onSort(key)} data-testid={`sort-${key}`}>
            {SORT_LABEL[key]}
            <span aria-hidden="true">{active ? (view.dir === "asc" ? "↑" : "↓") : ""}</span>
          </button>
          {note && <InfoTip label={`About ${SORT_LABEL[key]}`}>{note}</InfoTip>}
        </span>
      </th>
    );
  };

  return (
    <div className={c.tableCard}>
      <div className={`pp-focus ${c.scroll}`} role="region" aria-label="Clients" tabIndex={0}>
        <table className={c.table} data-testid="clients-table">
          <thead>
            <tr>
              {sortHead("client")}
              {sortHead("importance", false, `Based on each client's share of total volume over the last ${clientsConfig.tierDays} days.`)}
              <th scope="col" className={c.th}>
                Services
              </th>
              {sortHead("volume", true, "Change compared with the previous period of the same length.")}
              <th scope="col" className={c.th}>
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className={c.noMatch} data-testid="no-match">
                  {view.q.trim() ? `No client matches "${view.q.trim()}".` : "No client matches these filters."}
                </td>
              </tr>
            )}
            {rows.map((cl) => (
              <tr
                key={cl.id}
                className={`pp-row ${c.row}`}
                data-testid="client-row"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a, button")) return;
                  router.push(hrefFor(cl));
                }}
              >
                <td className={c.td}>
                  <Link href={hrefFor(cl)} className={`pp-focus ${c.clientLink}`} data-client-name={cl.name}>
                    {cl.name}
                  </Link>
                </td>
                <td className={c.td}>{IMPORTANCE_LABEL[cl.tier]}</td>
                <td className={`${c.td} ${c.services}`}>
                  <ServicesCell names={cl.services.map((s) => s.name)} />
                </td>
                <td className={`${c.td} ${c.right}`}>
                  <span className={c.volume}>
                    {formatCount(cl.totalVolume)}
                    {cl.status !== "new" && cl.status !== "not_enough_data" && cl.volumeChangePct !== null && (
                      <VolumeChange pct={cl.volumeChangePct} />
                    )}
                  </span>
                </td>
                <td className={c.td}>
                  <StatusPill status={cl.status} reason={statusReason(cl.status, cl.signals, days)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function VolumeChange({ pct }: { pct: number }) {
  const text = formatChange(pct);
  const words = text === "0%" ? "No change" : `${pct > 0 ? "Up" : "Down"} ${text.replace(/^[+-]/, "")}`;
  return (
    <span className={c.small}>
      <span aria-hidden="true">{text}</span>
      <span className="pp-sr-only">{words} compared with the previous period</span>
    </span>
  );
}
