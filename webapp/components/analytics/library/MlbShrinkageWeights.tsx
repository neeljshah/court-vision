import { displayMeasurement, type LabField, type LabRow } from "@/lib/analytics/labTypes";
import type { ResearchRow } from "@/lib/analytics/researchTypes";
import styles from "./MlbShrinkageWeights.module.css";

type Props = { rows: ResearchRow[]; field: LabField; onSelect: (row: LabRow) => void };

function show(value: unknown, unit: LabField["unit"] = "number") {
  return displayMeasurement(typeof value === "number" ? value : null, { key: "", label: "", unit });
}

export function MlbShrinkageWeights({ rows, field, onSelect }: Props) {
  const group = rows[0]?.bindingValues;
  const batting = group?.group_key === "platoon_vs_lhp";
  return <section className={styles.panel} aria-label="Rate weights">
    <h3>{batting ? "On-base rate against left-handed pitchers" : "Strike rate on out-of-zone pitches"}</h3>
    <p>The group mean is <strong>{show(group?.pooled_mean, "percent")}</strong> across {show(group?.group_rows)} source rows.
      Its fitted strength is {show(group?.kappa)}. Smaller samples give the mean more weight.
      Each bar splits 100% of the estimate between the raw rate and that mean.</p>
    <p>Ordered by <strong>{field.label.toLowerCase()}</strong>. Select a row to inspect the calculation.</p>
    {rows.map(row => {
      const v = row.values;
      const shift = v.regression;
      return <button type="button" className={styles.entry} key={row.id} onClick={() => onSelect(row)}>
        <span className="sr-only">Inspect </span>
        <span className={styles.heading}>
          <strong>{row.label}</strong>
          <span>{show(v.n)} {batting ? "plate appearances" : "pitches"}</span>
        </span>
        <span className={styles.rates}>
          <span>Raw <b>{show(v.raw_rate, "percent")}</b></span>
          <span>Shrunk <b>{show(v.shrunk_rate, "percent")}</b></span>
          <span>Change <b>{shift !== null && shift > 0 ? "+" : ""}{show(shift, "pp")}</b></span>
        </span>
        {v.raw_weight !== null && v.group_weight !== null ?
          <span aria-hidden="true" className={styles.bar}>
            <span style={{ width: `${v.raw_weight * 100}%` }} />
            <span style={{ width: `${v.group_weight * 100}%` }} />
          </span> : <span className={styles.missing}>Weights unavailable</span>}
        <span className={styles.weights}>
          <span>Raw weight <b>{show(v.raw_weight, "percent")}</b></span>
          <span>Group weight <b>{show(v.group_weight, "percent")}</b></span>
        </span>
      </button>;
    })}
  </section>;
}
