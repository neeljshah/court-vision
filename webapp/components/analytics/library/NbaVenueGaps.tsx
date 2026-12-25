import { displayMeasurement, type LabRow } from "@/lib/analytics/labTypes";
import type { ResearchPopulation } from "@/lib/analytics/researchComparisonPolicy";
import styles from "./NbaVenueGaps.module.css";

type Props = {
  rows: LabRow[];
  populations: ResearchPopulation[];
  onInspect: (row: LabRow, population: string) => void;
};

export function NbaVenueGaps({ rows, populations, onInspect }: Props) {
  const seasons = populations.filter(p => p.compatibility === "compatible" && p.key !== "partition=pooled");
  if (seasons.length < 2) return null;
  const categories = [...new Set(rows.map(row => row.label))];
  const complete = categories.flatMap(label => {
    const cells = seasons.flatMap(season => {
      const row = rows.find(r => r.label === label && season.rowIds.includes(r.id));
      const gap = row?.values.relative_gap;
      return row && typeof gap === "number" && Number.isFinite(gap) ? [{ row, gap, season }] : [];
    });
    return cells.length === seasons.length ? [{ label, cells }] : [];
  });
  if (!complete.length) return null;
  const changed = complete.filter(({ cells }) => cells.some(c => c.gap > 0) && cells.some(c => c.gap < 0));
  return <details className={styles.panel}>
    <summary>{changed.length} of {complete.length} categories changed sign across seasons</summary>
    <p>These relative gaps were positive in one season and negative in another. The count uses all categories
      with a gap in every season, regardless of filters. Select a gap to open its season and clear the search.</p>
    {changed.map(({ label, cells }) => (
      <div key={label} className={styles.line}>
        <strong>{label}</strong>
        <div className={styles.values}>
          {cells.map(({ row, gap, season }) => {
            const value = (gap > 0 ? "+" : "") + displayMeasurement(gap, { key: "relative_gap", label, unit: "percent", digits: 3 });
            return <button key={season.key} type="button" aria-label={`Inspect ${label}, ${season.label}, ${value}`}
              onClick={() => onInspect(row, season.key)}>
              <span>{season.label}</span>{value}
            </button>;
          })}
        </div>
      </div>
    ))}
  </details>;
}
