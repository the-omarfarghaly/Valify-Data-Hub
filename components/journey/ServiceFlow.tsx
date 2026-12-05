import type { RowDetail } from "@/lib/journey/view";
import { pct } from "@/lib/journey/view";
import type { RowKind } from "@/lib/journey/types";
import j from "./journey.module.css";

const n = (x: number) => x.toLocaleString("en-US");

/** Numbered service chips: 1 OCR, 2 Liveness, 3 Face match. */
export function FlowTrail({ steps, label }: { steps: string[]; label: string }) {
  return (
    <ol className={j.trail} aria-label={label}>
      {steps.map((s, i) => (
        <li key={`${s}${i}`} className={j.trailStep}>
          <span className={j.trailNum} aria-hidden="true">
            {i + 1}
          </span>
          {s}
        </li>
      ))}
    </ol>
  );
}

function intro(kind: RowKind, flow: string[]): string {
  if (kind === "other") return "These sessions called services in an order that fits no product of this client. The orders they took are below.";
  if (kind === "nocall") return "These sessions were created but never called a service, so they have no flow.";
  if (flow.length === 0)
    return "This client's sessions do not follow one order, so there is no expected flow. Passed counts every session the client's bundle marked as passed, whatever order it took. Each order's own passed share is below.";
  if (flow.length === 1) return "This product calls one service.";
  return `This product's expected flow has ${flow.length} services, in this order.`;
}

/**
 * The flow a row is about, before its outcomes: the expected order (if any) and the service orders
 * its sessions actually took in the period, with sessions and passed share for each.
 */
export function ServiceFlow({ p, kind, headingLevel = 3 }: { p: RowDetail; kind: RowKind; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const { top, more } = p.orders;
  const showTable = kind !== "nocall" && top.length > 0;
  return (
    <>
      <H className={j.blockTitle}>Service flow</H>
      <p className={j.quiet}>{intro(kind, p.flow)}</p>
      {p.flow.length > 0 && <FlowTrail steps={p.flow} label="Expected flow" />}
      {showTable && (
        <table className={j.mini}>
          <caption className={j.captionLeft}>Services called, in order, in this period</caption>
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col" className={j.num}>Sessions</th>
              <th scope="col" className={j.num}>Passed</th>
            </tr>
          </thead>
          <tbody>
            {top.map((o) => (
              <tr key={o.steps.join(">") || "none"}>
                <td>
                  {o.steps.length ? o.steps.join(" › ") : "No service called"}
                  {o.expected && <span className={j.tag}>Expected flow</span>}
                </td>
                <td className={j.num}>{n(o.sessions)}</td>
                <td className={j.num}>{o.sessions ? pct(o.passed / o.sessions, 1) : ""}</td>
              </tr>
            ))}
            {more.orders > 0 && (
              <tr>
                <td className={j.quiet}>{n(more.orders)} other orders</td>
                <td className={j.num}>{n(more.sessions)}</td>
                <td className={j.num}>{more.sessions ? pct(more.passed / more.sessions, 1) : ""}</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </>
  );
}
