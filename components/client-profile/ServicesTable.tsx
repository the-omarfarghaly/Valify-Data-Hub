import Link from "next/link";
import { serviceLabel, serviceUsage } from "@/config/services";
import { InfoTip } from "@/components/journey/InfoTip";
import { StatusPill } from "@/components/clients/StatusPill";
import { VolumeChange } from "@/components/clients/VolumeChange";
import { formatCount, formatPercent, formatShare } from "@/lib/clients/format";
import { rowId, type ServiceProfile } from "@/lib/clients/profile";
import c from "@/components/clients/clients.module.css";
import p from "./client-profile.module.css";

const SIDE_LABEL = { our: "Our side", user: "User side" } as const;

interface Props {
  services: ServiceProfile[];
  failuresHref: (service: string) => string;
  journeyHref: string;
}

/** Service | Volume | Success rate | Main failure reason | Status, with links to Failures and Journey. */
export function ServicesTable({ services, failuresHref, journeyHref }: Props) {
  return (
    <div className={c.tableCard}>
      <div className={`pp-focus ${c.scroll}`} role="region" aria-label="Services" tabIndex={0}>
        <table className={c.table} data-testid="services-table">
          <thead>
            <tr>
              <th scope="col" className={c.th}>Service</th>
              <th scope="col" className={`${c.th} ${c.right}`}>
                <span className={c.thInner}>
                  Volume
                  <InfoTip label="About Volume">Change compared with the previous period of the same length.</InfoTip>
                </span>
              </th>
              <th scope="col" className={`${c.th} ${c.right}`}>Success rate</th>
              <th scope="col" className={c.th}>Main failure reason</th>
              <th scope="col" className={c.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.name} id={rowId(s.name)} tabIndex={-1} className={`pp-row pp-focus ${p.row}`} data-testid="service-row" data-service={s.name}>
                <td className={c.td}>
                  <span className={p.serviceCell}>
                    <span className={p.serviceName}>
                      {serviceLabel(s.name)}
                      {serviceUsage(s.name) && <span className={p.label}>{serviceUsage(s.name)}</span>}
                    </span>
                    <span className={p.rowLinks}>
                      <Link className={`pp-focus ${p.rowLink}`} href={failuresHref(s.name)} data-testid="view-failures">
                        View failures
                      </Link>
                      <Link className={`pp-focus ${p.rowLink}`} href={journeyHref} data-testid="view-journey">
                        View journey
                      </Link>
                    </span>
                  </span>
                </td>
                <td className={`${c.td} ${c.right}`}>
                  <span className={c.volume}>
                    {formatCount(s.volume)}
                    {s.status !== "new" && s.status !== "not_enough_data" && s.volumeChangePct !== null && <VolumeChange pct={s.volumeChangePct} />}
                  </span>
                </td>
                <td className={`${c.td} ${c.right}`}>
                  <span className={c.volume}>
                    {s.successRate === null ? <span className={c.muted}>No calls</span> : formatPercent(s.successRate)}
                    {s.previousSuccessRate !== null && <span className={c.small}>was {formatPercent(s.previousSuccessRate)}</span>}
                  </span>
                </td>
                <td className={c.td}>
                  {s.topFailureReason === null ? (
                    <span className={c.muted}>No failures</span>
                  ) : (
                    <span className={p.reason}>
                      {s.topFailureReason} ({formatShare(s.topFailureShare ?? 0)})
                      {s.side && <span className={p.label}>{SIDE_LABEL[s.side]}</span>}
                    </span>
                  )}
                </td>
                <td className={c.td}>
                  <StatusPill status={s.status} reason={s.reason} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
