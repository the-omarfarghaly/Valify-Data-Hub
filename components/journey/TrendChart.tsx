import { formatDay } from "@/lib/dates";
import { pct } from "@/lib/journey/view";
import j from "./journey.module.css";

/** Small line chart of a weekly share. Weeks with no session leave a gap. The table below it holds the same numbers. */
export function TrendChart({ points }: { points: { week: string; value: number | null }[] }) {
  const W = 720;
  const H = 200;
  const L = 48;
  const R = 16;
  const T = 16;
  const B = 32;
  const vals = points.map((p) => p.value).filter((v): v is number => v !== null);
  if (!vals.length) return <p className={j.quiet}>No sessions in the snapshot weeks.</p>;
  const lo = Math.max(0, Math.floor((Math.min(...vals) - 0.05) * 10) / 10);
  const hi = Math.min(1, Math.ceil((Math.max(...vals) + 0.05) * 10) / 10);
  const x = (i: number) => L + (points.length === 1 ? 0 : (i * (W - L - R)) / (points.length - 1));
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
  const segs: string[] = [];
  let d = "";
  points.forEach((p, i) => {
    if (p.value === null) {
      if (d) segs.push(d);
      d = "";
      return;
    }
    d += `${d ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`;
  });
  if (d) segs.push(d);
  const ticks = [lo, (lo + hi) / 2, hi];
  return (
    <svg className={j.trend} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Passed share by week, from ${pct(lo)} to ${pct(hi)}. Values are in the table below.`}>
      {ticks.map((t) => (
        <g key={t}>
          <line className={j.trendGrid} x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
          <text className={j.trendAxis} x={L - 8} y={y(t) + 4} textAnchor="end">
            {pct(t)}
          </text>
        </g>
      ))}
      {segs.map((p) => (
        <path key={p} className={j.trendLine} d={p} />
      ))}
      {points.map((p, i) =>
        p.value === null ? null : <circle key={p.week} className={j.trendDot} cx={x(i)} cy={y(p.value)} r={3} />,
      )}
      {points.map((p, i) =>
        i % 2 === 0 || i === points.length - 1 ? (
          <text key={`t${p.week}`} className={j.trendAxis} x={x(i)} y={H - 8} textAnchor="middle">
            {formatDay(p.week, false)}
          </text>
        ) : null,
      )}
    </svg>
  );
}
