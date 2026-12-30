// LinePair.tsx -- one or two lines over game time, one small panel per sport, all on one vertical
// scale that starts at zero. A server component: no client code. The panel is 340 units wide, so its
// text stays readable when a phone scales the drawing down. Callers put the values in a table below.
import type { ReactNode } from "react";
import { linePath, linear, niceScale } from "@/components/analytics/charts/scale";
import "./row-chart.css";
import styles from "./LinePair.module.css";

export type LineTone = "model" | "market" | "third";
export type LineSeries = { key: string; name: string; tone: LineTone };
/** `label` names the point in its tooltip when the axis label and x do not, for example a range of minutes. */
export type LineRow = { x: number; label?: string; n: number; values: Record<string, number> };
export type LinePanel = { key: string; name: string; xLabel: string; ticks: number[]; rows: LineRow[]; sample: string };

export interface LinePairProps {
  id: string;
  /** Says what the chart shows as a finding; callers compute it from the rows. */
  title: ReactNode;
  yLabel: string;
  series: LineSeries[];
  panels: LinePanel[];
  caption: ReactNode;
  format: (value: number) => string;
}

const W = 340, H = 236, LEFT = 34, RIGHT = 10, TOP = 28, BOTTOM = 42;
// The market is dashed on every analytics page, so colour is never the only difference.
const STROKE: Record<LineTone, { color: string; dash?: string }> = {
  model: { color: "var(--series-1)" }, market: { color: "var(--series-2)", dash: "6 4" }, third: { color: "var(--ink-2)" },
};

export function LinePair({ id, title, yLabel, series, panels, caption, format }: LinePairProps) {
  const values = panels.flatMap((panel) => panel.rows.flatMap((row) => series.map((line) => row.values[line.key])));
  if (!values.length) return null;
  const scale = niceScale(0, Math.max(...values), 5);
  const sy = linear(0, scale.max, H - BOTTOM, TOP);
  return (
    <figure className="rc" aria-labelledby={`${id}-title`} data-chart={id}>
      <h3 id={`${id}-title`} className="rc-title">{title}</h3>
      {series.length > 1 ? <p className="rc-legend">{series.map((line) => (
        <span key={line.key}><svg width="30" height="8" aria-hidden="true"><line x1="0" x2="30" y1="4" y2="4" stroke={STROKE[line.tone].color} strokeWidth="2.5" strokeDasharray={STROKE[line.tone].dash} /></svg>{line.name}</span>
      ))}</p> : null}
      <div className={styles.panels}>{panels.map((panel) => {
        const xs = panel.rows.map((row) => row.x);
        const sx = linear(Math.min(...xs), Math.max(...xs), LEFT + 8, W - RIGHT - 8);
        return <div key={panel.key} className={styles.panel} data-panel={panel.key}>
          <p className={styles.name}>{panel.name}</p>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${panel.name}: ${series.map((line) => line.name).join(" and ")} by ${panel.xLabel.toLowerCase()}. The values are in the table below the charts.`}>
            <text x="2" y="12">{yLabel}</text>
            {scale.ticks.map((tick) => <g key={tick}>
              <line x1={LEFT} x2={W - RIGHT} y1={sy(tick)} y2={sy(tick)} stroke={tick === 0 ? "var(--ink-3)" : "var(--rule)"} />
              <text x={LEFT - 6} y={sy(tick) + 4} textAnchor="end">{Number(tick.toPrecision(6))}</text>
            </g>)}
            {panel.ticks.map((tick) => <text key={tick} x={sx(tick)} y={H - BOTTOM + 17} textAnchor="middle">{tick}</text>)}
            {series.map((line) => <g key={line.key} data-line={line.key}>
              <path d={linePath(panel.rows.map((row) => ({ x: row.x, y: row.values[line.key] })), sx, sy)} fill="none" stroke={STROKE[line.tone].color} strokeWidth="2.25" strokeDasharray={STROKE[line.tone].dash} />
              {panel.rows.map((row) => <circle key={row.x} cx={sx(row.x).toFixed(1)} cy={sy(row.values[line.key]).toFixed(1)} r="2.8" fill={STROKE[line.tone].color}><title>{`${row.label ?? `${panel.xLabel} ${row.x}`}: ${line.name} ${format(row.values[line.key])}, ${row.n} forecasts`}</title></circle>)}
            </g>)}
            <text x={(LEFT + W - RIGHT) / 2} y={H - 6} textAnchor="middle">{panel.xLabel}</text>
          </svg>
          <p>{panel.sample}</p>
        </div>;
      })}</div>
      <figcaption className="rc-caption">{caption}</figcaption>
    </figure>
  );
}
