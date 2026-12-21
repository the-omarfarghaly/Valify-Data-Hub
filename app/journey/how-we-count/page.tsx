import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth/guard";
import Link from "next/link";
import { SOURCE_NOTE } from "@/lib/journey/copy";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { journeyThresholds } from "@/config/thresholds";
import s from "@/components/pulse/pulse.module.css";
import j from "@/components/journey/journey.module.css";

export const metadata: Metadata = { title: "How we count: Journey: Product Pulse" };
// Checked per request: who is signed in decides whether the page shows.
export const dynamic = "force-dynamic";

const t = journeyThresholds;

const ITEMS: { term: string; text: string }[] = [
  { term: "Session", text: "One bundle session: one run of a client's verification flow. Each session is counted once." },
  { term: "Not started", text: "The session was created, but no service was called. The cause is not confirmed." },
  { term: "Passed", text: "The session is marked complete and successful." },
  { term: "Failed", text: "The session is marked complete but not successful." },
  { term: "Stopped before finishing", text: "A service was called, but the session was never marked complete." },
  {
    term: "Expected order",
    text: "The most common order of two or more services among this client's passed sessions in the last 4 full weeks. Some clients run several products, each with its own order.",
  },
  { term: "Followed the full path", text: "The session called exactly the services of the expected order, in that order." },
  { term: "Retried a step", text: "The session called the same service twice or more. For OCR, only a second call for the same side of the ID counts." },
  { term: "Stops most at", text: "The last step of the expected order that most sessions reached before they stopped without passing." },
  {
    term: "Why sessions ended",
    text: "Read from the last service call of each session that did not pass: a failed call with its code, a check that did not pass, a step that never started, or no reason in the data.",
  },
  {
    term: "Status",
    text: `Worse or Better when the passed share moved by ${t.passedPts.red} points or more against the previous period of the same length. Can't compare when either period has fewer than ${t.minSessionsToCompare} sessions.`,
  },
  {
    term: "Data source: SDK + API and API only",
    text: SOURCE_NOTE,
  },
  { term: "Came back within 7 days", text: "A new session on the same device for the same client within 7 days. A device is not always one person." },
  {
    term: "Periods",
    text: "Whole weeks, Monday to Sunday, Cairo time. The data is a weekly snapshot, so the current week is not shown until it ends.",
  },
];

export default async function HowWeCount() {
  await requireAccess("/journey/how-we-count");
  return (
    <div className={s.page}>
      <PulseHeader
        current="journey"
        title="How we count"
        lead="Definitions used on the Journey page."
        meta={
          <Link className={`pp-focus ${j.back}`} href="/journey">
            ‹ Back to Journey
          </Link>
        }
      />
      <main className={s.main}>
        <dl className={j.card} style={{ margin: 0 }}>
          {ITEMS.map((i) => (
            <div key={i.term} className={j.block}>
              <dt className={j.blockTitle}>{i.term}</dt>
              <dd style={{ margin: 0 }}>{i.text}</dd>
            </div>
          ))}
        </dl>
        <p className={s.footnote}>Source of every rule: the Journey data spec in docs/Journey_Data_Spec.md and the decision log in docs/journey/DECISIONS.md.</p>
      </main>
    </div>
  );
}
