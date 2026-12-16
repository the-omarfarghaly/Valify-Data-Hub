import Link from "next/link";
import { SOURCE_COPY } from "@/lib/journey/copy";
import { JOURNEY_DEFAULTS, journeyQuery } from "@/lib/journey/period";
import { formatCount, formatShare } from "@/lib/clients/format";
import type { PortfolioClient } from "@/lib/clients/portfolio";
import { failuresHref, type ClientsFilters } from "@/lib/clients/range";
import { IMPORTANCE_LABEL } from "@/lib/clients/tier";
import { formatCairoDateTime, formatRange } from "@/lib/dates";
import c from "./clients.module.css";

const INTEGRATION = { sdk: SOURCE_COPY.app.label, api: SOURCE_COPY.server.label } as const;

/** Level 2 stub: the client's facts and its services, ranked. Level 2 will be built here later. */
export function ClientDetail({ client, filters }: { client: PortfolioClient; filters: ClientsFilters }) {
  return (
    <>
      <dl className={c.facts} data-testid="client-facts" data-client-name={client.name}>
        <dt>Importance</dt>
        <dd>{IMPORTANCE_LABEL[client.tier]}</dd>
        <dt>API or SDK</dt>
        <dd>{INTEGRATION[client.integrationType]}</dd>
        <dt>Volume</dt>
        <dd>
          {formatCount(client.totalVolume)} calls, {formatRange(filters.range)}
        </dd>
        <dt>Last transaction</dt>
        <dd>{client.lastActiveAt ? `${formatCairoDateTime(client.lastActiveAt)} (Cairo time)` : "None in this period"}</dd>
        {client.accounts.length > 1 && (
          <>
            <dt>Account names</dt>
            <dd>
              {client.accounts.map((a, i) => (
                <span key={a} data-client-name={a}>
                  {i > 0 && ", "}
                  {a}
                </span>
              ))}
            </dd>
          </>
        )}
      </dl>

      <div className={c.tableCard}>
        <div className={`pp-focus ${c.scroll}`} role="region" aria-label="Services" tabIndex={0}>
          <table className={c.table} style={{ minWidth: 480 }} data-testid="client-services">
            <thead>
              <tr>
                <th scope="col" className={c.th}>Service</th>
                <th scope="col" className={`${c.th} ${c.right}`}>Calls</th>
                <th scope="col" className={`${c.th} ${c.right}`}>Share of calls</th>
              </tr>
            </thead>
            <tbody>
              {client.services.length === 0 && (
                <tr>
                  <td colSpan={3} className={c.noMatch}>No calls in this period.</td>
                </tr>
              )}
              {client.services.map((s) => (
                <tr key={s.name}>
                  <td className={c.td}>{s.name}</td>
                  <td className={`${c.td} ${c.right}`}>{formatCount(s.volume)}</td>
                  <td className={`${c.td} ${c.right}`}>{formatShare(s.sharePct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <nav className={c.links} aria-label="More about this client">
        <Link className={`pp-focus ${c.textLink}`} href={failuresHref(filters, client.mainAccount)} data-testid="link-failures">
          Failures for this client
        </Link>
        <Link className={`pp-focus ${c.textLink}`} href={`/journey${journeyQuery({ ...JOURNEY_DEFAULTS, env: filters.env })}`} data-testid="link-journey">
          Journey page
        </Link>
      </nav>
    </>
  );
}
