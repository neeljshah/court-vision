import type { ResearchAnalysis, ResearchRow } from "@/lib/analytics/researchTypes";
import { displayMeasurement } from "@/lib/analytics/labTypes";
import styles from "./SoccerMinuteGaps.module.css";

type Props = {
  summary: NonNullable<ResearchAnalysis["minuteSummary"]>;
  rows: ResearchRow[];
  visible: ResearchRow[];
  onSelect: (row: ResearchRow) => void;
};

const pp = (value: number | null) => displayMeasurement(value, { label: "Gap", key: "gap", unit: "pp" });

export function SoccerMinuteGaps({ summary, rows, visible, onSelect }: Props) {
  const max = Math.max(0, ...rows.map(row => row.values.contribution ?? 0));
  return <section className={styles.panel} aria-label="Minute contributions">
    <header>
      <h3>Full sample weighted gap</h3>
      <strong>{pp(summary.weightedGap)}</strong>
    </header>
    <p>{summary.coverage}</p>
    <p>Each contribution is the absolute gap times the range's share of included rows.
      {max > 0 && <> A full bar represents {pp(max)}, the largest contribution across all ranges.</>} Values are in percentage points (pp).</p>
    {visible.length > 0 && <>
      <div className={styles.headings} aria-hidden="true">
        <span>Minutes</span><span>Rows</span><span>Abs. gap</span><span>Contribution</span>
      </div>
      {visible.map(row => {
        const { n, ece, contribution } = row.values;
        return <button type="button" className={styles.row} key={row.id} onClick={() => onSelect(row)}>
          <span><span className="sr-only">Inspect </span>{row.label.replace(" minutes", "")}<span className="sr-only"> minutes</span></span>
          <span>{n === null ? "Unavailable" : n.toLocaleString("en-US")}<span className="sr-only"> rows</span></span>
          <span><span className="sr-only">Absolute gap </span>{pp(ece)}</span>
          <strong><span className="sr-only">Weighted contribution </span>{pp(contribution)}</strong>
          {contribution !== null && max > 0 && <span aria-hidden="true" className={styles.track}>
            <span style={{ width: `${100 * contribution / max}%` }} />
          </span>}
        </button>;
      })}
      <p>Ranges stay in match order. Search keeps the full denominator. Select a range for its source values.</p>
    </>}
  </section>;
}
