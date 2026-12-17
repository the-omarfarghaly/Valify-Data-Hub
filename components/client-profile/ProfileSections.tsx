import Link from "next/link";
import { UpdatedLine } from "@/components/clients/ClientsSections";
import { ClientsError } from "@/components/clients/ClientsStates";
import { logQueryFailure } from "@/lib/bigquery/errors";
import { formatAgo, formatCount, formatPercent } from "@/lib/clients/format";
import { failuresHref, type ClientsFilters } from "@/lib/clients/range";
import { IMPORTANCE_LABEL } from "@/lib/clients/tier";
import { getClientProfile, type ClientProfileData } from "@/lib/data/client-profile";
import type { DateRange } from "@/lib/data/service-performance-types";
import { cairoDate, formatDay } from "@/lib/dates";
import { JOURNEY_DEFAULTS, journeyQuery } from "@/lib/journey/period";
import { ClientHeader } from "./ClientHeader";
import { DailyVolumeChart } from "./DailyVolumeChart";
import { ServiceAttentionCards } from "./ServiceAttentionCards";
import { ServicesTable } from "./ServicesTable";
import c from "@/components/clients/clients.module.css";
import p from "./client-profile.module.css";

interface Props {
  rawId: string;
  filters: ClientsFilters;
  tier: DateRange;
  today: string;
  backHref: string;
}

/** Header and the three blocks for one client, or the error, not found and no traffic states. */
export async function ProfileSections({ rawId, filters, tier, today, backHref }: Props) {
  let data: ClientProfileData;
  try {
    data = await getClientProfile(filters.env, filters.range, tier, rawId);
  } catch (err) {
    logQueryFailure("Client Profile", err);
    return (
      <>
        <ClientHeader filters={filters} today={today} backHref={backHref} title="Client" />
        <main className={c.main}>
          <ClientsError />
        </main>
      </>
    );
  }

  if (data.kind === "not_found") {
    return (
      <>
        <ClientHeader filters={filters} today={today} backHref={backHref} title="Client not found" />
        <main className={c.main}>
          <p className={c.empty} data-testid="client-not-found">
            No client has this ID.{" "}
            <Link className={`pp-focus ${c.textLink}`} href={backHref}>
              Go back to Clients Portfolio
            </Link>
          </p>
        </main>
      </>
    );
  }

  const { client, profile, stage } = data;
  // Production and stage on the same dates, one under the other, so their patterns line up.
  const charts = (
    <div className={p.charts}>
      <DailyVolumeChart chart={profile.chart} label="Production" />
      {stage && <DailyVolumeChart chart={stage.chart} label="Stage" testId="stage-chart" />}
    </div>
  );
  const labels = (
    <span className={p.labels} data-testid="client-labels">
      <span className={p.label}>{IMPORTANCE_LABEL[data.tier]} importance</span>
      <span className={p.label}>{data.integrationType === "sdk" ? "SDK" : "API"}</span>
    </span>
  );
  const hasTraffic = profile.transactions > 0;
  const summary = hasTraffic && (
    <p className={p.summary} data-testid="profile-summary">
      {formatCount(profile.transactions)} transactions · {formatPercent(profile.successRate ?? 0)} success rate
      {client.lastAt && ` · Last transaction ${formatAgo(client.lastAt)}`}
    </p>
  );
  const journeyHref = `/journey${journeyQuery({ ...JOURNEY_DEFAULTS, env: filters.env, client: client.mainAccount })}`;

  return (
    <>
      <ClientHeader filters={filters} today={today} backHref={backHref} title={<span data-client-name={client.name}>{client.name}</span>} labels={labels} summary={summary} />
      <main className={c.main}>
        {hasTraffic ? (
          <>
            <ServiceAttentionCards signals={profile.signals} />
            {charts}
            <ServicesTable services={profile.services} failuresHref={(s) => failuresHref(filters, client.mainAccount, s)} journeyHref={journeyHref} />
            <UpdatedLine queriedAt={data.queriedAt} />
          </>
        ) : (
          <>
            <p className={c.empty} data-testid="client-no-traffic">
              No production transactions for this client in this period.{client.lastAt && ` Last transaction: ${formatDay(cairoDate(client.lastAt))}.`}
            </p>
            {/* With stage accounts, both lines still show, so production stopping and stage going on line up. */}
            {stage && charts}
          </>
        )}
      </main>
    </>
  );
}
