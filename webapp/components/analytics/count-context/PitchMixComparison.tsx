"use client";

import { useState } from "react";
import type { CountContextData } from "@/lib/analytics/countContext";
import { countMix, mixGroups, mixLabel, orderMix } from "@/lib/analytics/countMix";
import { exportLabCSV } from "../lab/LabTable";
import { pitchName } from "../pitchLabels";
import styles from "./PitchMixComparison.module.css";

const count = (n: number | null) => n?.toLocaleString("en-US") ?? "Unavailable";

function Gap({ value, scale }: { value: number | null; scale: number }) {
  if (value === null) return <span className={styles.gap}>Gap unavailable</span>;
  const width = scale ? 50 * Math.abs(value) / scale : 0;
  return <span className={styles.gap}>
    <span className={styles.track} aria-hidden="true">
      <span style={{ width: width + "%", left: (value < 0 ? 50 - width : 50) + "%" }} />
    </span>
    <span><span className="sr-only">Ahead minus behind </span>{value > 0 ? "+" : ""}{(value * 100).toFixed(2)} pp</span>
  </span>;
}

export function PitchMixComparison({ data }: { data: CountContextData }) {
  const [order, setOrder] = useState("gap");
  const mix = countMix(data);
  if (!mix) return <p id="pitch-mix" className="cc-empty">A three-group pitch mix is unavailable in this snapshot.</p>;
  const { dataset, groups } = mix;
  const rows = orderMix(mix.rows, order);
  const scale = Math.max(...rows.map(row => Math.abs(row.values.gap ?? 0)));
  return <section id="pitch-mix" className="cc-class-section" aria-labelledby="mix-heading">
    <h2 id="mix-heading">Pitch mix by count</h2>
    <p className="cc-intro">Compare the share of each pitch type when the pitcher was behind, even or ahead before the pitch.
      Each group uses only pitches with a recorded type.</p>
    <div className={styles.samples}>
      {groups.map((group, i) => <div key={group.id}>
        <strong>{mixLabel[mixGroups[i]]}</strong>
        <span>{count(group.pitchTypeN)} classified</span>
        <span>{count(group.missingN)} missing type</span>
      </div>)}
    </div>
    <div className={styles.actions}>
      <label>Sort pitch types
        <select value={order} onChange={e => setOrder(e.target.value)}>
          <option value="gap">Largest absolute gap</option>
          {mixGroups.map(id => <option key={id} value={id}>Highest share when {id}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => exportLabCSV(dataset, rows)}>Export pitch mix CSV</button>
    </div>
    <p className="cc-note">The gap is ahead minus behind in percentage points (pp), calculated before rounding.
      Bars extend left for a lower share when ahead and right for a higher share. Counts appear below each share.</p>
    <ol className={styles.list} aria-label="Pitch types by count group">
      {rows.map(({ id, values }) => <li key={id}>
        <h3>{pitchName(id)} <small>{id}</small></h3>
        <dl className={styles.shares}>
          {mixGroups.map(key => {
            const share = values[key];
            return <div key={key}>
              <dt>{mixLabel[key]}</dt>
              <dd>{share === null ? "Unavailable" : <>{(share * 100).toFixed(2)}%<small>{count(values[key + "_n"])}</small></>}</dd>
            </div>;
          })}
        </dl>
        <Gap value={values.gap} scale={scale} />
      </li>)}
    </ol>
    <p className="cc-note">The 2025 Statcast snapshot lists up to ten types per group. Unlisted shares stay blank in the CSV.
      Shares and gaps export as fractions. Two-strike and three-ball counts overlap the groups above.
      Pitchers and game situations vary across groups.</p>
  </section>;
}
