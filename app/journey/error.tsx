"use client";

import { JourneyError } from "@/components/journey/JourneyStates";
import s from "@/components/pulse/pulse.module.css";

export default function JourneyErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className={s.page}>
      <main className={s.main}>
        <JourneyError onRetry={reset} />
      </main>
    </div>
  );
}
