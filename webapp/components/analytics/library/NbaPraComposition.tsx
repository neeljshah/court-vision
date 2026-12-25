import { displayMeasurement, type LabField, type LabRow } from "@/lib/analytics/labTypes";
import type { ResearchRow } from "@/lib/analytics/researchTypes";
import styles from "./NbaPraComposition.module.css";

const parts = [
  ["Points", "scoring_share", "pts_per36", "var(--cv-blue)"],
  ["Rebounds", "rebound_share", "reb_per36", "var(--cv-teal)"],
  ["Assists", "assist_share", "ast_per36", "var(--cv-amber)"],
] as const;

type Props = {
  rows: ResearchRow[];
  field: LabField;
  onSelect: (row: LabRow) => void;
};

export function NbaPraComposition({ rows, field, onSelect }: Props) {
  return <section className={styles.panel} aria-label="PRA composition">
    <h3>Points, rebounds and assists per 36 minutes</h3>
    <p>Each full bar represents 100% of one entry's PRA. Each share appears with its rate per 36 minutes.
      Sorting by <strong>{field.label}</strong> keeps the original box index ranks. Different spellings can have separate samples.</p>
    {rows.map(row => {
      const v = row.values;
      const complete = parts.every(([, key]) => v[key] !== null && Number.isFinite(v[key]) && v[key]! >= 0);
      const rank = row.bindingValues?.source_rank;
      const show = (key: string, unit: "percent" | "number" = "number") =>
        displayMeasurement(v[key], { key, label: key, unit, digits: key === "games" ? 0 : 2 });
      const source = typeof rank === "number" ? `Box index #${rank}` : "Box index rank unavailable";
      return <button type="button" className={styles.entry} key={row.id} onClick={() => onSelect(row)}>
        <span className="sr-only">Inspect </span>
        <span className={styles.heading}>
          <strong>{row.label}</strong>
          <span data-selected={field.key === "pra_per36"}>{show("pra_per36")} PRA / 36</span>
        </span>
        <span className={styles.support}>
          <span>{source}</span>
          <span data-selected={field.key === "games"}>{show("games")} games</span>
          <span data-selected={field.key === "minutes"}>{show("minutes")} min</span>
        </span>
        {complete ? <span className={styles.bar} aria-hidden="true">
          {parts.map(([, key, , color]) => <span key={key} style={{ width: `${v[key]! * 100}%`, backgroundColor: color }} />)}
        </span> : <span className={styles.missing}>Composition unavailable</span>}
        <span className={styles.labels}>{parts.map(([label, key, rate, color]) =>
          <span key={key} data-selected={field.key === key || field.key === rate}>
            <span className={styles.label}><i aria-hidden="true" style={{ backgroundColor: color }} />{label}</span>
            <span className={styles.numbers}><b>{show(key, "percent")}</b> <span>{show(rate)}<span className="sr-only"> per 36 minutes</span></span></span>
          </span>
        )}</span>
      </button>;
    })}
  </section>;
}
