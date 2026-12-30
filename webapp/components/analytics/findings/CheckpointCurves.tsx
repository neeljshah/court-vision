// CheckpointCurves.tsx -- in-game Brier score by checkpoint, one panel per sport: market, model and the
// score-only baseline. The table under each panel holds the values. Server component, no client JS.
import { linePath, linear, niceScale } from "@/components/analytics/charts/scale";
import styles from "./CheckpointCurves.module.css";

export type CurveRow = { label: string; n: number; market: number; model: number; naive: number };
type Panel = { name: string; unit: string; rows: CurveRow[] };

// A small box, so the 13-unit labels stay readable when a phone scales the drawing down.
const W = 400, H = 270, LEFT = 44, RIGHT = 12, TOP = 12, BOTTOM = 46;
const LINES = [["market", "Market", "var(--series-2)", undefined], ["model", "Model", "var(--series-1)", "7 3"], ["naive", "Score-only baseline", "var(--ink-3)", "2 4"]] as const;

export function CheckpointCurves({ panels }: { panels: Panel[] }) {
  const top = niceScale(0, Math.max(...panels.flatMap((p) => p.rows.flatMap((r) => [r.market, r.model, r.naive]))), 5);
  const sy = linear(0, top.max, H - BOTTOM, TOP);
  const ahead = panels.flatMap((p) => p.rows).filter((r) => r.market < r.model).length, total = panels.flatMap((p) => p.rows).length;
  return <figure className={styles.figure} aria-labelledby="checkpoint-curves-title">
    <h3 id="checkpoint-curves-title">The market scores better than the model at {ahead} of {total} checkpoints</h3>
    <p className={styles.key}>{LINES.map(([key, name, color, dash]) => <span key={key}><svg width="30" height="8" aria-hidden="true"><line x1="0" x2="30" y1="4" y2="4" stroke={color} strokeWidth="2.5" strokeDasharray={dash} /></svg>{name}</span>)}</p>
    <div className={styles.panels}>{panels.map((panel) => {
      const sx = linear(0, panel.rows.length - 1, LEFT + 6, W - RIGHT - 6), every = Math.ceil(panel.rows.length / 6);
      return <div key={panel.name}>
        <p className={styles.name}>{panel.name}</p>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${panel.name}: Brier score by ${panel.unit}. The values are in the table below.`}>
          {top.ticks.map((t) => <g key={t}><line x1={LEFT} x2={W - RIGHT} y1={sy(t)} y2={sy(t)} stroke="var(--rule)" /><text x={LEFT - 6} y={sy(t) + 4} textAnchor="end">{t.toFixed(1)}</text></g>)}
          {panel.rows.map((r, i) => i % every === 0 ? <text key={r.label} x={sx(i)} y={H - BOTTOM + 18} textAnchor="middle">{r.label}</text> : null)}
          {LINES.map(([key, , color, dash]) => <g key={key}>
            <path d={linePath(panel.rows.map((r, i) => ({ x: i, y: r[key] })), sx, sy)} fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={dash} />
            {key === "naive" ? null : panel.rows.map((r, i) => <circle key={r.label} cx={sx(i)} cy={sy(r[key])} r="3" fill={color} />)}
          </g>)}
          <text x={(LEFT + W) / 2} y={H - 8} textAnchor="middle">{panel.unit}</text>
        </svg>
        <p className={styles.sample}>{panel.rows.reduce((sum, r) => sum + r.n, 0).toLocaleString("en-US")} rows. Fewest at one checkpoint: {Math.min(...panel.rows.map((r) => r.n)).toLocaleString("en-US")}.</p>
      </div>;
    })}</div>
    <figcaption>Brier score, up the side: 0 is best, lower is better. Rows from one game are close to copies of each other, and checkpoints with few rows jump around. The file has no interval.</figcaption>
  </figure>;
}
