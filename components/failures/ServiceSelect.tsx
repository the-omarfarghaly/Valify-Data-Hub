"use client";

import { serviceText } from "@/config/services";
import { usePathname, useRouter } from "next/navigation";
import { useId, useTransition } from "react";
import s from "@/components/pulse/pulse.module.css";
import f from "./failures.module.css";

/** Changes ?service= and reloads the numbers; other URL parameters are kept. */
export function ServiceSelect({ options, value }: { options: string[]; value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const id = useId();
  return (
    <div className={s.group}>
      <label htmlFor={id} className={s.groupLabel}>
        Service
      </label>
      <select
        id={id}
        className={`pp-focus ${f.select}`}
        value={value}
        disabled={pending}
        onChange={(e) => {
          const q = new URLSearchParams(window.location.search);
          if (e.target.value) q.set("service", e.target.value);
          else q.delete("service");
          q.delete("code");
          const qs = q.toString();
          startTransition(() => router.push(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false }));
        }}
      >
        <option value="">All services</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {serviceText(o)}
          </option>
        ))}
      </select>
    </div>
  );
}
