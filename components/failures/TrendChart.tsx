"use client";

import { useId, useState, type PointerEvent } from "react";
import type { CodeDetail } from "@/lib/data/failures-types";
import { formatDay } from "@/lib/dates";
import { fmtInt } from "@/lib/failures/format";
import f from "./failures.module.css";

const W = 560;
const H = 180;
const PAD = { l: 44, r: 12, t: 12, b: 26 };

function niceMax(v: number): number {
  if (v <= 4) return 4;
  const mag = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * mag >= v) return m * mag;
  return 10 * mag;
}

/**
 * Failures per day for one code: selected period (solid line) and the same days of the previous
 * period (dashed gray line). Legend and a table view are always present; hover shows both values.
 */
export function TrendChart({ daily, periodDays }: { daily: CodeDetail["daily"]; periodDays: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const id = useId();
  const n = daily.length;
  const max = niceMax(Math.max(1, ...daily.map((d) => Math.max(d.count, d.previousCount))));
  const x = (i: number) => PAD.l + (n <= 1 ? (W - PAD.l - PAD.r) / 2 : (i * (W - PAD.l - PAD.r)) / (n - 1));
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const path = (key: "count" | "previousCount") =>
    daily.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(" ");
  const ticks = [0, max / 2, max];
  const xLabels = n <= 1 ? [0] : [0, Math.floor((n - 1) / 2), n - 1];

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * (W - PAD.l - PAD.r);
    const i = n <= 1 ? 0 : Math.round((px / (W - PAD.l - PAD.r)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const h = hover !== null ? daily[hover] : null;

  return (
    <figure className={f.chart} aria-labelledby={`${id}-cap`}>
      <figcaption id={`${id}-cap`} className={f.chartCaption}>
        Failures per day: selected {periodDays} days against the same days of the previous {periodDays} days
      </figcaption>
      <div className={f.legend} aria-hidden="true">
        <span className={f.legendItem}>
          <svg width="22" height="8">
            <line x1="0" y1="4" x2="22" y2="4" className={f.lineCurrent} />
          </svg>
          Selected period
        </span>
        <span className={f.legendItem}>
          <svg width="22" height="8">
            <line x1="0" y1="4" x2="22" y2="4" className={f.linePrevious} />
          </svg>
          Previous period
        </span>
      </div>
      <div className={f.chartBox}>
        <svg viewBox={`0 0 ${W} ${H}`} className={f.chartSvg} role="img" aria-label="Line chart of failures per day. The numbers are in the table below.">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className={f.grid} />
              <text x={PAD.l - 6} y={y(t)} className={f.axisText} textAnchor="end" dominantBaseline="middle">
                {fmtInt(t)}
              </text>
            </g>
          ))}
          {xLabels.map((i) => (
            <text key={i} x={x(i)} y={H - 6} className={f.axisText} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>
              {formatDay(daily[i].day, false)}
            </text>
          ))}
          <path d={path("previousCount")} className={f.linePrevious} fill="none" />
          <path d={path("count")} className={f.lineCurrent} fill="none" />
          {h && hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className={f.crosshair} />
              <circle cx={x(hover)} cy={y(h.previousCount)} r={4} className={f.dotPrevious} />
              <circle cx={x(hover)} cy={y(h.count)} r={4} className={f.dotCurrent} />
            </g>
          )}
          <rect
            x={PAD.l}
            y={PAD.t}
            width={W - PAD.l - PAD.r}
            height={H - PAD.t - PAD.b}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
        {h && hover !== null && (
          <div
            className={f.tooltip}
            style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > n / 2 ? "-105%" : "5%"})` }}
            aria-hidden="true"
          >
            <strong>{formatDay(h.day)}</strong>: {fmtInt(h.count)} failures
            <br />
            {formatDay(h.previousDay)}: {fmtInt(h.previousCount)} failures
          </div>
        )}
      </div>
      <details className={f.details}>
        <summary className="pp-focus">Show daily numbers</summary>
        <table className={f.miniTable}>
          <caption className="pp-sr-only">Failures per day</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col" className={f.num}>
                Count
              </th>
              <th scope="col">Previous period day</th>
              <th scope="col" className={f.num}>
                Count
              </th>
            </tr>
          </thead>
          <tbody>
            {daily.map((d) => (
              <tr key={d.day}>
                <td>{formatDay(d.day)}</td>
                <td className={f.num}>{fmtInt(d.count)}</td>
                <td>{formatDay(d.previousDay)}</td>
                <td className={f.num}>{fmtInt(d.previousCount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
