"use client";

import { JourneyError } from "@/components/journey/JourneyStates";
import { PulseHeaderBase as PulseHeader } from "@/components/pulse/PulseHeaderBase";
import s from "@/components/pulse/pulse.module.css";

export default function JourneyErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className={s.page}>
      <PulseHeader current="journey" title="Journey" lead="Where sessions stop, and which clients are most affected." />
      <main className={s.main}>
        <JourneyError onRetry={reset} />
      </main>
    </div>
  );
}
