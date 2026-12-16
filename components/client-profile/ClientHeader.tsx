import Link from "next/link";
import type { ReactNode } from "react";
import { HeaderControls } from "@/components/clients/HeaderControls";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import type { ClientsFilters } from "@/lib/clients/range";
import p from "./client-profile.module.css";

interface Props {
  filters: ClientsFilters;
  today: string;
  /** Every Level 1 URL parameter, so the back link restores Clients Portfolio exactly. */
  backQuery: string;
  title: ReactNode;
  labels?: ReactNode;
  summary?: ReactNode;
}

/** Back link, H1 with labels, environment and date range, one summary line. */
export function ClientHeader({ filters, today, backQuery, title, labels, summary }: Props) {
  return (
    <PulseHeader
      current="clients"
      title={title}
      art={false}
      above={
        <Link href={`/clients${backQuery ? `?${backQuery}` : ""}`} className={`pp-focus ${p.backLink}`} data-testid="back-to-clients">
          Clients Portfolio
        </Link>
      }
      titleAddon={labels}
      meta={summary}
      aside={
        <HeaderControls
          key={`${filters.env}:${filters.range.start}:${filters.range.end}`}
          env={filters.env}
          preset={filters.preset}
          range={filters.range}
          today={today}
          search={false}
        />
      }
    />
  );
}
