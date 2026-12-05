import { JourneyLoading } from "@/components/journey/JourneyStates";
import s from "@/components/pulse/pulse.module.css";

export default function Loading() {
  return (
    <div className={s.page}>
      <main className={s.main}>
        <JourneyLoading />
      </main>
    </div>
  );
}
