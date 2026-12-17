"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { clientsConfig } from "@/lib/clients/clients.config";
import { attentionClients, type PortfolioClient, type PortfolioSummary } from "@/lib/clients/portfolio";
import { applyView, IMPORTANCE_FILTERS, nextSort, paginate, parseView, viewToSearch, type ViewState } from "@/lib/clients/view";
import { AttentionCards } from "./AttentionCards";
import { OPEN_SINGLE_EVENT } from "./ClientSearch";
import { ClientsTable } from "./ClientsTable";
import { ServiceFilter } from "./ServiceFilter";
import { SummaryBanner } from "./SummaryBanner";
import { replaceSearch } from "./useClientsNav";
import c from "./clients.module.css";

interface Props {
  clients: PortfolioClient[];
  summary: PortfolioSummary;
  days: number;
}

/** Summary line, attention cards and the client list, with the browser-side view kept in the URL. */
export function ClientsView({ clients, summary, days }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const view = parseView(new URLSearchParams(params.toString()));
  const viewKey = viewToSearch(view, new URLSearchParams());
  const [page, setPage] = useState({ key: viewKey, n: 1 });
  const pageN = page.key === viewKey ? page.n : 1;

  // The whole Level 1 URL travels to the client page, so its back link restores this view exactly.
  const query = params.toString();
  const hrefFor = (cl: PortfolioClient) => `/clients/${cl.id}${query ? `?${query}` : ""}`;
  const listed = applyView(clients, view);
  const shown = paginate(listed, pageN, clientsConfig.pageSize);
  const cards = attentionClients(clients, clientsConfig.maxAttentionCards);

  const setView = (next: Partial<ViewState>) => replaceSearch(viewToSearch({ ...view, ...next }, new URLSearchParams(window.location.search)));

  useEffect(() => {
    const open = () => listed.length === 1 && router.push(hrefFor(listed[0]));
    window.addEventListener(OPEN_SINGLE_EVENT, open);
    return () => window.removeEventListener(OPEN_SINGLE_EVENT, open);
  });

  // Show only flagged or churned clients: other filters are cleared so the list matches the count.
  const show = (s: ViewState["show"]) => {
    setView({ show: s, importance: "all", q: "", services: [] });
    document.getElementById("clients-list")?.scrollIntoView({ block: "start" });
  };
  const serviceOptions = [...clients.flatMap((cl) => cl.services.map((s) => s.name)).reduce((m, n) => m.set(n, (m.get(n) ?? 0) + 1), new Map<string, number>())]
    .map(([name, n]) => ({ name, clients: n }))
    .sort((a, b) => b.clients - a.clients || a.name.localeCompare(b.name));

  return (
    <>
      <SummaryBanner summary={summary} onShow={show} />
      <AttentionCards clients={cards} flaggedCount={summary.flaggedCount} hrefFor={hrefFor} onSeeAll={() => show("flagged")} />
      <section className={c.listBlock} id="clients-list" aria-label="All clients">
        <div className={c.toolbar}>
          {view.show !== "all" && (
            <span className={c.toolbarNote} data-testid="flagged-note">
              {{ churned: "Showing churned clients only.", stage: "Showing clients using only stage.", flagged: "Showing clients that need attention only." }[view.show]}
              <button type="button" className={`pp-btn pp-focus ${c.textLink}`} onClick={() => setView({ show: "all" })}>
                Show all clients
              </button>
            </span>
          )}
          <div className={c.toolbarEnd}>
            <ServiceFilter options={serviceOptions} selected={view.services} onChange={(services) => setView({ services })} />
          </div>
          <div role="group" aria-label="Importance" className={c.seg}>
            {IMPORTANCE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`pp-btn ${c.segBtn}`}
                aria-pressed={view.importance === f.id}
                data-testid={`importance-${f.id}`}
                onClick={() => setView({ importance: f.id })}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <ClientsTable rows={shown.rows} view={view} days={days} onSort={(k) => setView(nextSort(view, k))} hrefFor={hrefFor} />
        {shown.pages > 1 && (
          <nav className={c.pager} aria-label="Pages">
            <button type="button" className={`pp-btn pp-focus ${c.button}`} disabled={shown.page === 1} onClick={() => setPage({ key: viewKey, n: shown.page - 1 })}>
              Previous
            </button>
            <span aria-live="polite">
              Page {shown.page} of {shown.pages}
            </span>
            <button type="button" className={`pp-btn pp-focus ${c.button}`} disabled={shown.page === shown.pages} onClick={() => setPage({ key: viewKey, n: shown.page + 1 })} data-testid="page-next">
              Next
            </button>
          </nav>
        )}
      </section>
    </>
  );
}
