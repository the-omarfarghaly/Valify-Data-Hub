"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { AlertIcon, RetryIcon } from "@/components/pulse/icons";
import s from "@/components/pulse/pulse.module.css";

export function ErrorState() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <section role="alert" className={s.error}>
      <span className={s.errIcon}>
        <AlertIcon className={s.icon20} />
      </span>
      <div className={s.errBody}>
        <h2 className={s.errTitle}>We couldn&rsquo;t load the data</h2>
        <p className={s.muted} style={{ maxWidth: "none" }}>
          Something went wrong while getting data from BigQuery. Your filters are saved. Please try again. If it keeps
          happening, tell the data team.
        </p>
        <div className={s.actions} style={{ justifyContent: "flex-start", marginTop: 8 }}>
          <button
            className={`pp-btn ${s.primary}`}
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => router.refresh())}
          >
            <RetryIcon className={s.icon16} />
            {pending ? "Trying again" : "Try again"}
          </button>
        </div>
      </div>
    </section>
  );
}
