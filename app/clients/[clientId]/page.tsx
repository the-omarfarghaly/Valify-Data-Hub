import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth/guard";
import { Suspense } from "react";
import { ProfileLoading } from "@/components/client-profile/ProfileLoading";
import { ProfileSections } from "@/components/client-profile/ProfileSections";
import { parseClientsUrl, tierWindow } from "@/lib/clients/range";
import { todayCairo } from "@/lib/dates";
import s from "@/components/pulse/pulse.module.css";

export const metadata: Metadata = {
  title: "Client Profile: Product Pulse",
};

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ clientId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Client Profile (Level 2): what is going on with this client, and where to look next. */
export default async function ClientPage({ params, searchParams }: Props) {
  await requireAccess("/clients");
  const today = todayCairo();
  const [{ clientId }, query] = await Promise.all([params, searchParams]);
  const filters = parseClientsUrl(query, today);
  // Every parameter Level 1 passed (range, environment, search, filters, sort) goes back on the back link.
  const backQuery = new URLSearchParams(Object.entries(query).flatMap(([k, v]) => (v === undefined ? [] : [v].flat().map((x) => [k, x])))).toString();
  const backHref = `/clients${backQuery ? `?${backQuery}` : ""}`;
  const key = `${clientId}:${filters.env}:${filters.range.start}:${filters.range.end}`;

  return (
    <div className={s.page}>
      <Suspense key={key} fallback={<ProfileLoading filters={filters} today={today} backHref={backHref} />}>
        <ProfileSections rawId={clientId} filters={filters} today={today} tier={tierWindow(today)} backHref={backHref} />
      </Suspense>
    </div>
  );
}
