"use client";

import type { DateRange, Environment } from "@/lib/data/service-performance-types";
import { ENV_OPTIONS } from "@/components/pulse/Filters";
import type { RangePreset } from "@/lib/clients/range";
import { ClientSearch } from "./ClientSearch";
import { DateRangeControl } from "./DateRangeControl";
import { useClientsNav } from "./useClientsNav";
import c from "./clients.module.css";

interface Props {
  env: Environment;
  preset: RangePreset;
  range: DateRange;
  today: string;
  /** The client search box (Level 1). Default true. */
  search?: boolean;
}

/** Right side of the header row: environment, date range and, on Level 1, search. */
export function HeaderControls({ env, preset, range, today, search = true }: Props) {
  const { go } = useClientsNav();
  return (
    <div className={c.controls}>
      <div role="group" aria-label="Environment" className={c.seg}>
        {ENV_OPTIONS.map((e) => (
          <button
            key={e.id}
            type="button"
            data-testid={`env-${e.id}`}
            className={`pp-btn ${c.segBtn}`}
            aria-pressed={env === e.id}
            onClick={() => env !== e.id && go({ env: e.id, preset, range })}
          >
            {e.label}
          </button>
        ))}
      </div>
      <DateRangeControl env={env} preset={preset} range={range} today={today} />
      {search && <ClientSearch />}
    </div>
  );
}
