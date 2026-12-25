import { outsidePitchCount, pitchCell, type PitchSequencingClass, type PitchSequencingData } from "@/lib/analytics/pitchSequencing";
import { countClassLabel, pitchName } from "../pitchLabels";
import styles from "./PitchPairComparison.module.css";

type Props = {
  data: PitchSequencingData;
  row: number;
  column: number;
  onChange: (from: string, to: string) => void;
};

function count(value: number | null) {
  return value === null ? "unavailable" : value.toLocaleString("en-US");
}

export function PitchPairComparison({ data, row, column, onChange }: Props) {
  const from = data.pitchTypes[row], to = data.pitchTypes[column];
  const options = data.pitchTypes.map(code => <option key={code} value={code}>{pitchName(code)} ({code})</option>);
  const groups = [
    { title: "All counts", classes: data.classes.filter(group => group.id === "all") },
    { title: "By count before the next pitch", classes: data.classes.filter(group => group.id !== "all" && !group.overlapping) },
    { title: "Overlapping groups", classes: data.classes.filter(group => group.overlapping) },
  ];

  function comparison(group: PitchSequencingClass) {
    const cell = pitchCell(data, group, row, column);
    if (!cell) return null;
    const outside = outsidePitchCount(data, group, row);
    const label = countClassLabel(group.id);
    if (group.rowBelowFloor[row] == null) return <div key={group.id} className={styles.line}>
      <dt>{label}</dt><dd className={styles.masked}>Row status unavailable</dd>
    </div>;
    const rate = cell.probability;
    const usable = rate !== null && rate >= 0 && rate <= 1;
    const percent = usable ? (100 * rate).toFixed(2) + "%" : "Unavailable";
    return <div key={group.id} className={styles.line}>
      <dt>{label}</dt>
      {cell.masked ? <dd className={styles.masked}>Masked below the published floor</dd> : <dd>
        <span className={styles.track} aria-hidden="true">{usable && <span style={{ width: percent }} />}</span>
        <strong>{percent}</strong>
        <span>{count(cell.count)} of {count(cell.denominator)}</span>
        <span>Outside grid {count(outside)}</span>
      </dd>}
    </div>;
  }

  return <section className={styles.panel} aria-labelledby="ps-pair-heading">
    <h2 id="ps-pair-heading">Compare a pitch pair</h2>
    <div className={styles.controls}>
      <label>Previous pitch<select value={from} onChange={e => onChange(e.target.value, to)}>{options}</select></label>
      <label>Next pitch<select value={to} onChange={e => onChange(from, e.target.value)}>{options}</select></label>
    </div>
    <p>Each share shows how often {to} followed {from} on consecutive pitches from the same pitcher
      in a plate appearance. The count is measured before the second pitch.</p>
    <p>The denominator includes every recorded pair starting with {from} in that group.
      The outside count shows how many of those pairs end with a pitch type missing from the grid.</p>
    {groups.map(({ title, classes }) => !classes.length ? null : <div key={title} className={styles.block}>
      {title !== "All counts" && <h3>{title}</h3>}
      <dl aria-label={title}>{classes.map(comparison)}</dl>
    </div>)}
    <p>Bars use a 0% to 100% scale.{data.classes.some(group => group.overlapping) &&
      " Overlapping groups include pitches already counted in the main groups."}{" "}
      Differences can reflect the mix of pitchers and game situations.</p>
  </section>;
}
