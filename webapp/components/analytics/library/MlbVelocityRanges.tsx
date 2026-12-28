import { displayMeasurement, type LabField, type LabRow } from "@/lib/analytics/labTypes";
import { pitchName } from "../pitchLabels";
import styles from "./MlbVelocityRanges.module.css";

type Props = { rows: LabRow[]; allRows: LabRow[]; field: LabField; onSelect: (row: LabRow) => void };

function speedScale(rows: LabRow[]) {
  const bounds = rows.flatMap(({ values: v }) => v.spread === null ? [] : [v.p10!, v.p90!]);
  if (!bounds.length) return null;
  const low = Math.min(...bounds), high = Math.max(...bounds);
  const step = Math.max(10, Math.ceil((high - low) / 70) * 10);
  const start = Math.floor(low / step) * step;
  const end = Math.max(start + step, Math.ceil(high / step) * step);
  const percent = (value: number) => `${100 * value / (end - start)}%`;
  return {
    ticks: Array.from({ length: (end - start) / step + 1 }, (_, i) => start + i * step),
    position: (value: number) => percent(value - start),
    width: percent,
  };
}

const speed = (value: number | null) => value === null ? "Unavailable" : value.toFixed(1);

export function MlbVelocityRanges({ rows, allRows, field, onSelect }: Props) {
  const scale = speedScale(allRows);
  return <section aria-label="Release speed ranges" className={styles.panel}>
    <h3>Release speeds in mph</h3>
    <p>The line runs from the 10th to the 90th percentile. The dot marks the median.
      The range describes the spread of recorded pitches. It gives no estimate of uncertainty.</p>
    <p>Ordered by <strong>{field.label.toLowerCase()}</strong>. Search for one code or separate codes with commas.
      Select a row to inspect its inputs.</p>
    {scale && <div className={styles.axis} aria-hidden="true">
      {scale.ticks.map(tick => <span key={tick}>{tick}</span>)}
    </div>}
    {rows.map(row => {
      const { p10, p50, p90, spread, n } = row.values;
      const name = pitchName(row.label);
      return <button type="button" key={row.id} className={styles.row} onClick={() => onSelect(row)}>
        <span className={styles.head}>
          <strong><span className="sr-only">Inspect </span>{row.label}{name !== row.label && ` / ${name}`}</strong>
          <b><span className="sr-only">{field.label} </span>{displayMeasurement(row.values[field.key], field)}</b>
        </span>
        {scale && spread !== null && p10 !== null && p50 !== null && p90 !== null ?
          <span className={styles.track} aria-hidden="true">
            {scale.ticks.map(tick => <span className={styles.tick} key={tick} style={{ left: scale.position(tick) }} />)}
            <span className={styles.line} style={{ left: scale.position(p10), width: scale.width(spread) }} />
            <span className={styles.dot} style={{ left: scale.position(p50) }} />
          </span> : <span className={styles.empty}>Range unavailable</span>}
        <span className={styles.stats}>
          <span>P10 <b>{speed(p10)}</b></span>
          <span>Median <b>{speed(p50)}</b></span>
          <span>P90 <b>{speed(p90)}</b></span>
          <span>Speeds <b>{n?.toLocaleString("en-US") ?? "Unavailable"}</b></span>
        </span>
      </button>;
    })}
  </section>;
}
