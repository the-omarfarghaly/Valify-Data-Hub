"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { clientsConfig } from "@/lib/clients/clients.config";
import c from "./clients.module.css";

/** Plain message and a Retry button. */
export function ClientsError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div role="alert" className={c.error} data-testid="clients-error">
      <p>The client data could not be loaded.</p>
      <button type="button" className={`pp-btn pp-focus ${c.button}`} disabled={pending} onClick={() => startTransition(() => router.refresh())}>
        {pending ? "Retrying" : "Retry"}
      </button>
    </div>
  );
}

/** Skeletons for the summary line, the cards and the table rows. */
export function ClientsLoading() {
  return (
    <div aria-busy="true" aria-label="Loading clients" style={{ display: "contents" }}>
      <span className="pp-skel" style={{ width: 420, maxWidth: "100%", height: 14 }} aria-hidden="true" />
      <div className={c.skelCards} aria-hidden="true">
        {Array.from({ length: clientsConfig.maxAttentionCards }, (_, i) => (
          <span key={i} className={`pp-skel ${c.skelCard}`} />
        ))}
      </div>
      <div className={c.tableCard} aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={c.skelRow}>
            {Array.from({ length: 5 }, (_, j) => (
              <span key={j} className="pp-skel" style={{ height: 12 }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
