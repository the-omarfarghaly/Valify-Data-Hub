import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth/guard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footnotes, JourneyNotice } from "@/components/journey/JourneyStates";
import { JourneyFilters } from "@/components/journey/JourneyFilters";
import { TrendChart } from "@/components/journey/TrendChart";
import { SourceBadge } from "@/components/journey/SourceBadge";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { DataAsOf, LiveFallbackNotice } from "@/components/journey/DataAsOf";
import { ServiceFlow } from "@/components/journey/ServiceFlow";
import { getJourney, journeyToday } from "@/lib/data/journey";
import { formatDay, formatRange, todayCairo } from "@/lib/dates";
import { appBaseLine } from "@/lib/journey/page-model";
import { journeyQuery, parseJourneyFilters, spanDates } from "@/lib/journey/period";
import {
  appRuns,
  bundleApp,
  GAP_LABELS,
  livenessExits,
  noCallRows,
  parseTab,
  REPORT_TABS,
  serviceStats,
  weeklyTrend,
  type ReportTab,
} from "@/lib/journey/report";
import type { GapBucket } from "@/lib/journey/types";
import {
  appSummary,
  bundleLabel,
  clientLabel,
  isStale,
  ordersFor,
  pct,
  productLabel,
  rowDetail,
  sumRow,
} from "@/lib/journey/view";
import s from "@/components/pulse/pulse.module.css";
import j from "@/components/journey/journey.module.css";

export const metadata: Metadata = { title: "Journey report: Product Pulse" };
export const dynamic = "force-dynamic";

type Params = Promise<{ client: string; product: string }>;
// The live source can run the BigQuery queries during this request (D-21).
export const maxDuration = 300;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const n = (x: number) => x.toLocaleString("en-US");

export default async function JourneyReport({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  await requireAccess("/journey");
  const { client, product } = await params;
  const sp = await searchParams;
  const data = await getJourney();
  const { snapshot } = data;
  const f = parseJourneyFilters(sp, snapshot.weeks);
  const tab = parseTab(sp.tab);
  const env = snapshot.env[f.env];
  const id = `${client}-${product}`;
  const row = env.rows.find((r) => r.id === id);
  if (!row) notFound();

  const names = data.names;
  const bundle = env.bundles.find((b) => b.key === row.bundleKey)!;
  const multi = (env.clients.find((c) => c.key === row.clientKey)?.bundleKeys.length ?? 1) > 1;
  const title = `${clientLabel(row.clientKey, names)}${multi ? `, ${bundleLabel(bundle, names)}` : ""}`;
  const cur = spanDates(snapshot.weeks, f.cur);
  const prev = f.prev ? spanDates(snapshot.weeks, f.prev) : null;
  const w = sumRow(env.rowWeeks[row.id], f.cur, row.steps.length);
  const custom = f.period === "custom" ? { from: cur.start, to: cur.end } : {};
  const baseQuery = journeyQuery({ env: f.env, period: f.period, source: f.source, ...custom });
  const tabHref = (t: ReportTab) => {
    const q = new URLSearchParams(baseQuery.replace(/^\?/, ""));
    if (t !== "steps") q.set("tab", t);
    const qs = q.toString();
    return `/journey/${client}/${product}${qs ? `?${qs}` : ""}`;
  };
  const backQ = journeyQuery({ env: f.env, period: f.period, source: f.source, open: id, ...custom });
  const app = bundle.hasApp ? bundleApp(env, bundle.key, f.cur) : null;
  const appSum = bundle.hasApp ? appSummary(env, bundle.key, f.cur) : null;

  return (
    <div className={s.page}>
      <PulseHeader
        current="journey"
        title={title}
        lead={productLabel(row)}
        meta={
          <div className={j.crumbs}>
            <Link className={`pp-focus ${j.back}`} href={`/journey${backQ}`}>
              ‹ Back to Journey
            </Link>
            <SourceBadge hasApp={bundle.hasApp} appShare={appSum?.share ?? null} />
          </div>
        }
        aside={<DataAsOf data={data} />}
      />
      <JourneyFilters env={f.env} period={f.period} source={f.source} cur={cur} prev={prev} min={snapshot.weeks[0]} max={snapshot.dataThrough} />
      <main className={s.main}>
        <LiveFallbackNotice data={data} />
        {isStale(snapshot.dataThrough, journeyToday(todayCairo())) && (
          <JourneyNotice kind="stale" title="This data is more than 14 days old" body={`Snapshot of ${formatDay(snapshot.dataThrough)}. Updated when the weekly run or the snapshot script runs.`} />
        )}
        {row.prefix && <JourneyNotice kind="info" title="May be an early stop. Not confirmed" body="This product's services are the start of a longer product of the same client. The data cannot tell a planned short product from an early stop." />}
        <nav aria-label="Report sections" className={j.tabs}>
          {REPORT_TABS.map((t) => (
            <Link key={t.id} href={tabHref(t.id)} className={`pp-focus ${j.tab}`} aria-current={t.id === tab ? "page" : undefined} scroll={false}>
              {t.label}
            </Link>
          ))}
        </nav>

        {!w && tab !== "trend" ? (
          <section role="status" className={s.empty}>
            <h2 className={s.h2}>No sessions for this product in {formatRange(cur)}</h2>
            <p className={s.muted}>Open the Weekly trend tab to see other weeks.</p>
          </section>
        ) : tab === "steps" ? (
          <StepsTab row={row} w={w!} />
        ) : tab === "trend" ? (
          <TrendTab points={weeklyTrend(env, row, snapshot.weeks)} />
        ) : tab === "app" ? (
          <AppTab hasApp={bundle.hasApp} app={app} base={appSum && appSum.appSessions ? appBaseLine(appSum) : null} multi={bundle.multiProduct} />
        ) : tab === "back" ? (
          <BackTab hasApp={bundle.hasApp} app={app} multi={bundle.multiProduct} />
        ) : (
          <SessionsTab w={w!} />
        )}
        <Footnotes
          items={[
            `Period: ${formatRange(cur)}${prev ? `, compared with ${formatRange(prev)}` : ""}. ${f.env === "production" ? "Production" : "Stage"}.`,
            `Snapshot of ${formatDay(snapshot.dataThrough)}. Updated when the weekly run or the snapshot script runs.`,
          ]}
        />
      </main>
    </div>
  );
}

function StepsTab({ row, w }: { row: Parameters<typeof rowDetail>[0]; w: NonNullable<ReturnType<typeof sumRow>> }) {
  const d = rowDetail(row, w);
  const stats = serviceStats(row, w);
  const hotBar = d.highlight === null || d.highlight === 0 ? null : Math.min(d.highlight + 1, d.bars.length - 1);
  return (
    <div className={s.stack}>
      <section className={j.card}>
        <ServiceFlow p={{ ...d, orders: ordersFor(row, w, 15) }} kind={row.kind} headingLevel={2} />
      </section>
      {d.bars.length > 0 && (
        <section className={j.card} aria-labelledby="steps-h">
          <h2 id="steps-h" className={j.blockTitle}>
            Steps reached, in order
          </h2>
          <table className={j.mini}>
            <thead>
              <tr>
                <th scope="col">Step</th>
                <th scope="col" className={j.num}>Sessions</th>
                <th scope="col" className={j.num}>% of all sessions</th>
                <th scope="col" className={j.num}>% of previous step</th>
              </tr>
            </thead>
            <tbody>
              {d.bars.map((b, i) => (
                <tr key={b.label + i}>
                  <td className={i === hotBar ? j.attention : undefined}>{b.label}</td>
                  <td className={j.num}>{n(b.n)}</td>
                  <td className={j.num}>{pct(b.ofAll, 1)}</td>
                  <td className={j.num}>{i === 0 ? "" : pct(b.ofPrev, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {d.followedShare !== null && (
            <p className={j.quiet}>
              Followed the full path: {pct(d.followedShare, 1)} of the {n(d.started)} sessions that called a service. Retried a step: {pct(d.retriedShare, 1)}.
            </p>
          )}
          <p className={j.quiet}>
            Counts only sessions that called the expected steps in order from the first. The cards below count every session that called the
            service, in any order, so their numbers can be higher.
          </p>
        </section>
      )}
      <div className={j.grid2}>
        {stats.map((st) => (
          <section key={st.svc} className={j.card} aria-labelledby={`svc-${st.svc}`}>
            <h2 id={`svc-${st.svc}`} className={j.blockTitle}>
              {st.label}
            </h2>
            <p className={j.facts}>
              <span>
                Sessions that called it: <strong>{n(st.sessions)}</strong>
              </span>
              <span>
                Retried: <strong>{pct(st.retriedShare, 1)}</strong>
              </span>
              {st.median && (
                <span>
                  Median time: <strong>{st.median}</strong>
                </span>
              )}
            </p>
            {st.ends > 0 ? (
              <>
                <h3 className={j.quiet}>Why sessions ended here ({n(st.ends)} sessions that did not pass)</h3>
                <ul className={j.reasons}>
                  {st.reasons.map((r) => (
                    <li key={r.key}>
                      <span>{r.label}</span>
                      <span className={j.reasonN}>
                        {pct(r.share, 1)} ({n(r.n)})
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className={j.quiet}>No session that did not pass ended at this service.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function TrendTab({ points }: { points: ReturnType<typeof weeklyTrend> }) {
  return (
    <section className={j.card} aria-labelledby="trend-h">
      <h2 id="trend-h" className={j.blockTitle}>
        Passed share by week
      </h2>
      <TrendChart points={points.map((p) => ({ week: p.week, value: p.passedShare }))} />
      <table className={j.mini}>
        <thead>
          <tr>
            <th scope="col">Week starting</th>
            <th scope="col" className={j.num}>Sessions</th>
            <th scope="col" className={j.num}>Passed</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.week}>
              <td>{formatDay(p.week)}</td>
              <td className={j.num}>{n(p.sessions)}</td>
              <td className={j.num}>{p.passedShare === null ? "No sessions" : pct(p.passedShare, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const SERVER_ONLY = "No in-app detail: this client calls our API directly, without our SDK, so we see only the API calls.";

function AppTab({ hasApp, app, base, multi }: { hasApp: boolean; app: ReturnType<typeof bundleApp>; base: string | null; multi: boolean }) {
  if (!hasApp) return <p className={j.quiet}>{SERVER_ONLY}</p>;
  if (!app || !base) return <p className={j.quiet}>This client uses our mobile SDK, but no session in this period has app data.</p>;
  const runs = appRuns(app);
  const noCall = noCallRows(app);
  const lexit = livenessExits(app);
  return (
    <div className={s.stack}>
      <p className={j.quiet}>
        {base} Android and iOS only. No web SDK data.{multi ? " App data covers all products of this client's bundle." : ""}
      </p>
      <div className={j.grid2}>
        {runs.map((r) => (
          <section key={`${r.service}-${r.platform}`} className={j.card} aria-label={`${r.service}, ${r.platform}`}>
            <h2 className={j.blockTitle}>
              {r.service}, {r.platform}: {n(r.runs)} runs
            </h2>
            <ul className={j.reasons}>
              {r.exits.map((e) => (
                <li key={e.label}>
                  <span>{e.label}</span>
                  <span className={j.reasonN}>
                    {pct(e.share, 1)} ({n(e.n)})
                  </span>
                </li>
              ))}
            </ul>
            {r.lastScreens.length > 0 && (
              <>
                <h3 className={j.quiet}>Last screen of runs that did not finish</h3>
                <ul className={j.reasons}>
                  {r.lastScreens.map((x) => (
                    <li key={x.screen}>
                      <span>{x.screen}</span>
                      <span className={j.reasonN}>{n(x.n)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        ))}
      </div>
      {noCall.length > 0 && (
        <section className={j.card} aria-labelledby="nocall-h">
          <h2 id="nocall-h" className={j.blockTitle}>
            Sessions with no service called: what the app shows
          </h2>
          <ul className={j.reasons}>
            {noCall.map((x) => (
              <li key={x.label}>
                <span>{x.label}</span>
                <span className={j.reasonN}>{n(x.n)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {lexit.length > 0 && (
        <section className={j.card} aria-labelledby="lexit-h">
          <h2 id="lexit-h" className={j.blockTitle}>
            Liveness error exits with no reason: last event before the exit
          </h2>
          <table className={j.mini}>
            <thead>
              <tr>
                <th scope="col">Platform</th>
                <th scope="col">Last event</th>
                <th scope="col">Screen</th>
                <th scope="col" className={j.num}>Runs</th>
              </tr>
            </thead>
            <tbody>
              {lexit.map((x) => (
                <tr key={`${x.platform}${x.key}${x.screen}`}>
                  <td>{x.platform}</td>
                  <td>{x.key}</td>
                  <td>{x.screen || "Not logged"}</td>
                  <td className={j.num}>{n(x.n)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={j.quiet}>Reported as logged. The cause of these exits is not understood yet.</p>
        </section>
      )}
    </div>
  );
}

const BACK_LABELS = { not_passed: "Did not pass", passed: "Passed", not_started: "Not started" } as const;

function BackTab({ hasApp, app, multi }: { hasApp: boolean; app: ReturnType<typeof bundleApp>; multi: boolean }) {
  if (!hasApp) return <p className={j.quiet}>{SERVER_ONLY}</p>;
  const groups = (["not_passed", "passed", "not_started"] as const).filter((g) => app?.back[g]?.followed);
  const o = app?.ocrStop;
  if (!groups.length && !o) return <p className={j.quiet}>No session in this period has app data with 7 full days after it.</p>;
  return (
    <div className={s.stack}>
      <p className={j.quiet}>
        Same device and same client, a new session within 7 days. A device is not always one person. Only sessions with 7 full days of data after them are
        counted.{multi ? " Covers all products of this client's bundle." : ""}
      </p>
      {groups.length > 0 && (
        <section className={j.card} aria-labelledby="back-h">
          <h2 id="back-h" className={j.blockTitle}>
            Came back within 7 days
          </h2>
          <table className={j.mini}>
            <thead>
              <tr>
                <th scope="col">This session</th>
                <th scope="col" className={j.num}>Sessions</th>
                <th scope="col" className={j.num}>Came back</th>
                <th scope="col" className={j.num}>Next session passed</th>
                <th scope="col" className={j.num}>On a device with over 20 sessions</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => {
                const st = app!.back[g]!;
                return (
                  <tr key={g}>
                    <td>{BACK_LABELS[g]}</td>
                    <td className={j.num}>{n(st.followed)}</td>
                    <td className={j.num}>{pct(st.cameBack / st.followed, 1)}</td>
                    <td className={j.num}>{pct(st.cameBackPassed / st.followed, 1)}</td>
                    <td className={j.num}>{pct(st.busyDevice / st.sessions, 1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
      {o && o.withDevice > 0 && (
        <section className={j.card} aria-labelledby="ocr-h">
          <h2 id="ocr-h" className={j.blockTitle}>
            Sessions that stopped after OCR: what came next
          </h2>
          <p className={j.quiet}>
            {n(o.sessions)} sessions called OCR and nothing else; {n(o.withDevice)} ({pct(o.withDevice / o.sessions)}) have app data and can be followed. Time runs from
            the end of the last OCR call to the next session on the same device.
          </p>
          <table className={j.mini}>
            <thead>
              <tr>
                <th scope="col">Next session</th>
                <th scope="col" className={j.num}>Sessions</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(GAP_LABELS) as GapBucket[]).map((g) => (
                <tr key={g}>
                  <td>{GAP_LABELS[g]}</td>
                  <td className={j.num}>{n(o.gaps[g] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={j.facts}>
            <span>
              Within 10 min, starting with OCR again: <strong>{n(o.next10mOcr)}</strong>
            </span>
            <span>
              Within 10 min, starting with another service: <strong>{n(o.next10mOther)}</strong>
            </span>
          </p>
        </section>
      )}
    </div>
  );
}

function SessionsTab({ w }: { w: NonNullable<ReturnType<typeof sumRow>> }) {
  const rows = [
    ["Passed", w.passed],
    ["Failed", w.failed],
    ["Stopped before finishing", w.stopped],
    ["Not started (Cause not confirmed)", w.notStarted],
  ] as const;
  const app = w.app.android + w.app.ios + w.app.both;
  return (
    <section className={j.card} aria-labelledby="sess-h">
      <h2 id="sess-h" className={j.blockTitle}>
        Sessions in this period: {n(w.sessions)}
      </h2>
      <table className={j.mini}>
        <thead>
          <tr>
            <th scope="col">Outcome</th>
            <th scope="col" className={j.num}>Sessions</th>
            <th scope="col" className={j.num}>Share</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, v]) => (
            <tr key={label}>
              <td>{label}</td>
              <td className={j.num}>{n(v)}</td>
              <td className={j.num}>{pct(w.sessions ? v / w.sessions : 0, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={j.quiet}>
        With app data: {n(app)} (Android {n(w.app.android)}, iOS {n(w.app.ios)}, both {n(w.app.both)}). Single sessions are not listed: the snapshot holds counts
        only.
      </p>
    </section>
  );
}
