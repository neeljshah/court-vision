import { displayMeasurement, type LabRow } from "@/lib/analytics/labTypes";
import { contexts } from "@/lib/analytics/researchNbaTrueShooting";
import styles from "./TrueShootingSplits.module.css";

export function TrueShootingSplits({ row }: { row: LabRow }) {
  const v = row.values;
  const show = (key: string, unit: "percent" | "pp" | "number") =>
    displayMeasurement(v[key], { key, label: key, unit, digits: unit === "number" ? 0 : 2 });
  return <section className={styles.splits} aria-label="True shooting by context">
    <p>Overall TS% <strong>{show("overall_ts", "percent")}</strong> in {show("games", "number")} games.
      Mean absolute gap <strong>{show("mean_abs_gap", "pp")}</strong>.</p>
    <div className={styles.cards}>
      {contexts.map(c => {
        const key = c.key + "_gap", gap = v[key];
        const widest = gap !== null && Math.abs(gap) === v.largest_abs_gap;
        const [a, b] = c.sides.map(([side]) => v[side + "_n"]);
        const outside = v.games !== null && a !== null && b !== null ? v.games - a - b : null;
        return <article key={key} aria-label={c.name} data-widest={widest}>
          <h4>{c.name}</h4>
          <div className={styles.gap}>{widest && <span>Widest </span>}
            <strong>{gap !== null && gap > 0 && "+"}{show(key, "pp")}</strong>
          </div>
          <table aria-label={c.name + " shooting rates"}>
            <thead><tr><th scope="col">Split</th><th scope="col">TS%</th><th scope="col">Games</th></tr></thead>
            <tbody>{c.sides.map(([side, label]) => <tr key={side}>
              <th scope="row">{label}</th><td>{show(side + "_ts", "percent")}</td><td>{show(side + "_n", "number")}</td>
            </tr>)}</tbody>
          </table>
          {outside !== null && outside >= 0 && <small>{outside} {outside === 1 ? "game" : "games"} outside this split</small>}
        </article>;
      })}
    </div>
    <p>Each gap is the first rate minus the second, in percentage points. Opponent tiers exclude the middle teams.
      Each split uses its own sample and games can appear in more than one split.</p>
  </section>;
}
