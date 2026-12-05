"use client";

import { useState } from "react";
import { appBaseLine, type PanelData } from "@/lib/journey/page-model";
import { pct } from "@/lib/journey/view";
import { ServiceFlow } from "./ServiceFlow";
import j from "./journey.module.css";

const n = (x: number) => x.toLocaleString("en-US");

const SEG_CLASS = {
  passed: j.segPassed,
  failed: j.segFailed,
  stopped: j.segStopped,
  notStarted: j.segNotStarted,
} as const;

/** Level 1: what an opened row shows, in the order of the spec. */
export function RowPanel({ p, title }: { p: PanelData; title: string }) {
  const [mode, setMode] = useState<"all" | "prev">("all");
  const order = ["passed", "failed", "stopped", "notStarted"] as const;
  // highlight is the number of steps reached (bars[0] is "Session created"); the drop is at the next bar.
  const hotBar = p.highlight === null || p.highlight === 0 ? null : Math.min(p.highlight + 1, p.bars.length - 1);
  const outcomes = order.map((k) => p.outcomes.find((o) => o.key === k)!);

  return (
    <div className={j.panel} role="region" aria-label={`${title}: detail`}>
      <section className={`${j.block} ${j.blockWide}`}>
        <ServiceFlow p={p} kind={p.kind} />
      </section>

      <section className={`${j.block} ${j.blockWide}`}>
        <h3 className={j.blockTitle}>How sessions ended</h3>
        <div className={j.stack} role="img" aria-label={outcomes.map((o) => `${o.label} ${pct(o.share)}`).join(", ")}>
          {outcomes.map((o) => (o.n > 0 ? <span key={o.key} className={`${j.seg} ${SEG_CLASS[o.key]}`} style={{ width: `${o.share * 100}%` }} /> : null))}
        </div>
        <ul className={j.legend}>
          {outcomes.map((o) => (
            <li key={o.key}>
              <span className={`${j.swatch} ${SEG_CLASS[o.key]}`} aria-hidden="true" />
              {o.label}
              {o.key === "notStarted" ? " (Cause not confirmed)" : ""}: <strong>{pct(o.share)}</strong> ({n(o.n)})
            </li>
          ))}
        </ul>
        <p className={j.facts}>
          {p.followedShare !== null && (
            <span>
              Followed the full path: <strong>{pct(p.followedShare)}</strong>
            </span>
          )}
          <span>
            Retried a step: <strong>{pct(p.retriedShare)}</strong>
          </span>
          <span className={j.quiet}>Shares of the {n(p.started)} sessions that called a service.</span>
        </p>
        {p.bars.length > 0 && (
          <p className={j.quiet}>
            Passed counts every session the bundle marked as passed, in any order of calls. Steps reached counts only sessions that called the
            expected steps in order from the first, so it can be lower than Passed.
          </p>
        )}
      </section>

      {p.bars.length > 0 ? (
        <section className={j.block}>
          <div className={j.blockHead}>
            <h3 className={j.blockTitle}>Steps reached, in order</h3>
            <div className={j.switch} role="group" aria-label="Show bars as">
              <button type="button" className={`pp-btn pp-focus ${j.switchBtn}`} aria-pressed={mode === "all"} onClick={() => setMode("all")}>
                % of all sessions
              </button>
              <button type="button" className={`pp-btn pp-focus ${j.switchBtn}`} aria-pressed={mode === "prev"} onClick={() => setMode("prev")}>
                % of previous step
              </button>
            </div>
          </div>
          <ol className={j.bars}>
            {p.bars.map((b, i) => {
              const v = mode === "all" ? b.ofAll : b.ofPrev;
              // Mark the first step most sessions that did not pass never reached (the biggest drop).
              const hot = i === hotBar;
              return (
                <li key={b.label + i} className={`${j.bar} ${hot ? j.barHot : ""}`}>
                  <span className={j.barLabel}>
                    {b.label}
                    {hot && <span className="pp-sr-only"> (most sessions that did not pass never reached this step)</span>}
                  </span>
                  <span className={j.barTrack} aria-hidden="true">
                    <span className={j.barFill} style={{ display: "block", width: `${Math.max(0, Math.min(1, v)) * 100}%` }} />
                  </span>
                  <span className={j.barValue}>{pct(v)}</span>
                </li>
              );
            })}
          </ol>
          {p.highlight !== null && (
            <p className={j.quiet}>
              {p.highlight === 0
                ? "Most sessions that did not pass never called the first step. The cause is not confirmed, so no step is marked."
                : p.highlight === p.bars.length - 1
                  ? `Most sessions that did not pass reached all ${p.flow.length} steps and ended at step ${p.highlight}, ${p.bars[p.highlight].label}.`
                  : `Most sessions that did not pass stopped after step ${p.highlight} of ${p.flow.length} (${p.bars[p.highlight].label}) and never reached step ${p.highlight + 1} (${p.bars[p.highlight + 1].label}).`}
            </p>
          )}
          {p.prefix && <p className={j.note}>May be an early stop. Not confirmed.</p>}
        </section>
      ) : (
        <section className={j.block}>
          <h3 className={j.blockTitle}>Steps reached, in order</h3>
          <p className={j.quiet}>
            {p.kind === "nocall"
              ? "No service was called, so there are no steps."
              : "Not shown: there is no expected flow to measure against. See the orders under Service flow."}
          </p>
        </section>
      )}

      <section className={j.block}>
        {p.reasons ? (
          <>
            <h3 className={j.blockTitle}>{p.reasons.title}</h3>
            <ul className={j.reasons}>
              {p.reasons.top.map((r) => (
                <li key={r.key}>
                  <span>{r.label}</span>
                  <span className={j.reasonN}>
                    {pct(r.share)} ({n(r.n)})
                  </span>
                </li>
              ))}
              {p.reasons.noReason && (
                <li>
                  <span>{p.reasons.noReason.label}</span>
                  <span className={j.reasonN}>
                    {pct(p.reasons.noReason.share)} ({n(p.reasons.noReason.n)})
                  </span>
                </li>
              )}
            </ul>
            {p.reasons.distinct > 0 && (
              <a className={`pp-focus ${j.link}`} href={`${p.reportHref}${p.reportHref.includes("?") ? "&" : "?"}tab=steps`}>
                See all {p.reasons.distinct} reasons
              </a>
            )}
          </>
        ) : (
          <>
            <h3 className={j.blockTitle}>Why sessions ended</h3>
            <p className={j.quiet}>No session ended before passing in this period.</p>
          </>
        )}
      </section>

      <section className={`${j.block} ${j.blockWide}`}>
        {p.hasApp ? (
          p.app && p.app.appSessions > 0 ? (
            <>
              <h3 className={j.blockTitle}>From the app</h3>
              <p className={j.appFact}>
                {p.app.topExit
                  ? `${pct(p.app.topExit.share)} of app runs that did not finish ended with: ${p.app.topExitLabel}.`
                  : "Every app run in this period finished."}
              </p>
              <p className={j.quiet}>{appBaseLine(p.app)}</p>
              <div className={j.links}>
                <a className={`pp-focus ${j.link}`} href={`${p.reportHref}${p.reportHref.includes("?") ? "&" : "?"}tab=app`}>
                  See screens and how sessions ended
                </a>
                <a className={`pp-focus ${j.link}`} href={`${p.reportHref}${p.reportHref.includes("?") ? "&" : "?"}tab=back`}>
                  See who came back within 7 days
                </a>
              </div>
            </>
          ) : (
            <>
              <h3 className={j.blockTitle}>From the app</h3>
              <p className={j.quiet}>This client uses our mobile SDK, but no session in this period has app data.</p>
            </>
          )
        ) : (
          <p className={j.quiet}>No in-app detail: this client calls our API directly, without our SDK, so we see only the API calls.</p>
        )}
      </section>

      <div className={j.panelFoot}>
        <a className={`pp-focus ${j.link}`} href={p.reportHref}>
          Open full report
        </a>
      </div>
    </div>
  );
}
