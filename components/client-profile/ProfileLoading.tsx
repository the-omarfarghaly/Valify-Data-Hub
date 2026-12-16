import type { ClientsFilters } from "@/lib/clients/range";
import { ClientHeader } from "./ClientHeader";
import c from "@/components/clients/clients.module.css";
import p from "./client-profile.module.css";

/** Skeletons for every block while the client loads. */
export function ProfileLoading({ filters, today, backQuery }: { filters: ClientsFilters; today: string; backQuery: string }) {
  return (
    <>
      <ClientHeader
        filters={filters}
        today={today}
        backQuery={backQuery}
        title={<span className="pp-skel" style={{ width: 260, height: 32 }} aria-label="Loading client" />}
        summary={<span className="pp-skel" style={{ width: 360, maxWidth: "100%", height: 14 }} aria-hidden="true" />}
      />
      <main className={c.main} aria-busy="true">
        <div className={`${c.skelCards} ${p.cards}`} aria-hidden="true">
          {Array.from({ length: 3 }, (_, i) => (
            <span key={i} className={`pp-skel ${c.skelCard}`} />
          ))}
        </div>
        <span className="pp-skel" style={{ height: 270, borderRadius: 14 }} aria-hidden="true" />
        <div className={c.tableCard} aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className={c.skelRow}>
              {Array.from({ length: 5 }, (_, j) => (
                <span key={j} className="pp-skel" style={{ height: 12 }} />
              ))}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
