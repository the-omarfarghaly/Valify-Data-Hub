"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { niceTicks } from "@/lib/clients/chart-scale";
import { pointLabel, type ServiceProfileResult } from "@/lib/clients/profile";
import { formatDay } from "@/lib/dates";
import p from "./client-profile.module.css";

const HEIGHT = 220;
const PAD = { top: 8, right: 12, bottom: 24, left: 56 };

/**
 * One neutral line of transactions per day (or per week over 90 days). Hover snaps to the nearest
 * point; with keyboard focus, arrow keys move between points. A hidden table lists every value.
 */
export function DailyVolumeChart({
  chart,
  label,
  testId = "volume-chart",
}: {
  chart: ServiceProfileResult["chart"];
  /** "Production" or "Stage", so two charts on one page say which is which. */
  label: string;
  testId?: string;
}) {
  const total = chart.points.reduce((a, x) => a + x.value, 0);
  const headingId = useId();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1000);
  const [active, setActive] = useState<number | null>(null);
  const { points, granularity } = chart;
  const title = `${label}: ${granularity === "week" ? "weekly" : "daily"} transactions (${total.toLocaleString("en-US")} in this period)`;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ticks = niceTicks(Math.max(...points.map((x) => x.value)));
  const top = ticks[ticks.length - 1];
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
  const path = points.map((pt, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(pt.value).toFixed(1)}`).join("");
  const labelIdx = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * width;
    const i = Math.round(((px - PAD.left) / plotW) * (points.length - 1));
    setActive(Math.min(points.length - 1, Math.max(0, i)));
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -points.length, End: points.length }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    setActive((a) => Math.min(points.length - 1, Math.max(0, (a ?? (step > 0 ? -1 : points.length)) + step)));
  };

  const shown = active === null ? null : points[active];
  return (
    <section className={p.chart} aria-labelledby={headingId} data-testid={testId}>
      <h2 id={headingId} className={p.chartTitle} data-testid={`${testId}-title`}>
        {title}
      </h2>
      <div ref={box} style={{ position: "relative" }}>
        <svg
          className={p.plot}
          style={{ height: HEIGHT }}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img"
          tabIndex={0}
          aria-label={`${title}, ${points.length} points. Use the left and right arrow keys to read each point.`}
          onPointerMove={onMove}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          data-testid={`${testId}-plot`}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line className={p.grid} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
              <text className={p.axisText} x={PAD.left - 8} y={y(t) + 4} textAnchor="end">
                {t.toLocaleString("en-US")}
              </text>
            </g>
          ))}
          {labelIdx.map((i) => (
            <text key={i} className={p.axisText} x={x(i)} y={HEIGHT - 4} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}>
              {formatDay(points[i].start, false)}
            </text>
          ))}
          <path className={p.line} d={path} />
          {shown && active !== null && (
            <g>
              <line className={p.cross} x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotH} />
              <circle className={p.marker} cx={x(active)} cy={y(shown.value)} r={4} />
            </g>
          )}
        </svg>
        {shown && active !== null && (
          <div className={p.tooltip} style={tooltipPosition(x(active) / width)} data-testid={`${testId}-tooltip`}>
            {pointLabel(shown)}
          </div>
        )}
        <span className="pp-sr-only" aria-live="polite">
          {shown ? pointLabel(shown) : ""}
        </span>
      </div>
      {/* A table ignores the 1px size of pp-sr-only, so the wrapper carries it (else phones scroll sideways). */}
      <div className="pp-sr-only">
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{granularity === "week" ? "Week" : "Day"}</th>
            <th scope="col">Transactions</th>
          </tr>
        </thead>
        <tbody>
          {points.map((pt) => (
            <tr key={pt.start}>
              <td>{pt.start === pt.end ? formatDay(pt.start) : `${formatDay(pt.start)} to ${formatDay(pt.end)}`}</td>
              <td>{pt.value.toLocaleString("en-US")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}

/** Centered on the point, but kept inside the chart near either edge. */
function tooltipPosition(at: number) {
  const shift = at < 0.15 ? "0%" : at > 0.85 ? "-100%" : "-50%";
  return { left: `${at * 100}%`, transform: `translateX(${shift})` };
}
