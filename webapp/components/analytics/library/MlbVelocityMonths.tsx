import type { LabRow } from "@/lib/analytics/labTypes";
import { velocityMonths } from "@/lib/analytics/mlbVelocityMonths";
import styles from "./MlbVelocityMonths.module.css";

type Props = { rows: LabRow[]; onSelect: (row: LabRow) => void };

export function MlbVelocityMonths({ rows, onSelect }: Props) {
  if (!rows.length) return null;
  const full = rows.filter(row => row.values.apr_sep_change != null);
  const higher = full.filter(row => row.values.apr_sep_change! > 0);
  return <details className={styles.panel}>
    <summary>Monthly release speeds
      <span>April to September 2025</span>
    </summary>
    <p>{full.length
      ? `September medians exceeded April medians for ${higher.length} of ${full.length} matching pitch types with all six months.`
      : "No matching pitch type has all six months."} Each cell shows median mph and pitch count.
      A dash means unavailable. The range spans the lowest and highest monthly medians.</p>
    {rows.map(row => {
      const { apr_sep_change: change, six_month_range: range } = row.values;
      return <article key={row.id} aria-label={`${row.label} monthly speeds`} className={styles.line}>
        <div className={styles.header}>
          <button type="button" aria-label={`Inspect ${row.label} pitch measurements`} onClick={() => onSelect(row)}>
            {row.label}
          </button>
          {change != null && range != null
            ? <><span>Change <b>{change > 0 ? "+" : ""}{change.toFixed(1)} mph</b></span>
              <span>Range <b>{range.toFixed(1)} mph</b></span></>
            : <span>{row.note}</span>}
        </div>
        <dl className={styles.months}>
          {velocityMonths.map(month => {
            const speed = row.values[month.toLowerCase() + "_mph"];
            const count = row.values[month.toLowerCase() + "_n"];
            return <div key={month}>
              <dt>{month}</dt>
              <dd>{speed == null ? "-" : speed.toFixed(1)}
                <small>{count?.toLocaleString("en-US") ?? "-"}</small>
              </dd>
            </div>;
          })}
        </dl>
      </article>;
    })}
  </details>;
}
