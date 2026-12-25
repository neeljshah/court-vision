import type { ResearchRow } from "@/lib/analytics/researchTypes";
import styles from "./NbaLineupSigns.module.css";

type Props = { rows: ResearchRow[]; sign?: string; onSelect: (sign?: string) => void };

export function NbaLineupSigns({ rows, sign, onSelect }: Props) {
  const counts = new Map<string, number>();
  for (const label of ["Negative to positive", "Positive to negative", "Both positive", "Both negative"]) counts.set(label, 0);
  if (sign) counts.set(sign, 0);
  for (const row of rows) {
    const label = row.lineup!.sign;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const measured = rows.filter(row => row.values.reversal !== null);
  const crossed = measured.filter(row => row.values.reversal === 1).length;

  return <section className={styles.panel} aria-label="Lineup signs">
    <h3>{measured.length ? `${crossed} of ${measured.length} crossed zero` : "No matching lineups with both rates"}</h3>
    <p>Expected to observed net points per 48 minutes. Counts follow the residual filter and team or player search.
      Select a count to narrow the table and CSV. Select it again to clear.</p>
    <div className={styles.options}>
      {[...counts].map(([label, count]) => (
        <button type="button" key={label} aria-pressed={sign === label} disabled={!count && sign !== label}
          onClick={() => onSelect(sign === label ? undefined : label)}>
          <span>{label}</span><strong>{count}</strong>
        </button>
      ))}
    </div>
  </section>;
}
