import type { ComparisonEntity } from "@/lib/analytics/comparisonData";
import styles from "./BatterPitchSpeeds.module.css";

function speed(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function pitchSpeeds({ values }: ComparisonEntity) {
  const low = speed(values.velo_seen_p10);
  const median = speed(values.velo_seen_p50);
  const high = speed(values.velo_seen_p90);
  const ordered = (low === null || median === null || low <= median)
    && (median === null || high === null || median <= high)
    && (low === null || high === null || low <= high);
  const range = ordered && low !== null && high !== null ? { low, high } : null;
  return { low, median, high, ordered, range };
}

function reading(value: number | null) {
  return value === null ? "Unavailable" : value.toFixed(1);
}

function sample(entity: ComparisonEntity) {
  const count = entity.values.pitches_faced;
  return typeof count === "number" && Number.isSafeInteger(count) && count >= 0
    ? count.toLocaleString("en-US") + " pitches faced" : "Pitch count unavailable";
}

function eligibility(entity: ComparisonEntity) {
  if (typeof entity.floors !== "string") return null;
  const match = entity.floors.match(/^pitches_faced_(\d{4})>=(\d+)\b/);
  return match ? match[1] + " minimum of " + match[2] + " pitches faced" : null;
}

type Props = { a: ComparisonEntity; b: ComparisonEntity; sourceHref: string };

export function BatterPitchSpeeds({ a, b, sourceHref }: Props) {
  const rows = [a, b].map((entity) => ({ entity, ...pitchSpeeds(entity) }));
  const ranges = rows.flatMap(({ range }) => range ? [range] : []);
  // Keep the current atlas on one scale across swaps and new selections.
  const start = Math.floor(Math.min(75, ...ranges.map(r => r.low)) / 5) * 5;
  const step = Math.ceil((Math.max(100, ...ranges.map(r => r.high)) - start) / 5);
  const position = (mph: number) => ((mph - start) / step * 20) + "%";
  const floor = eligibility(a);
  const commonCutoff = a.asOf && a.asOf === b.asOf ? a.asOf : null;

  return <section className={styles.panel} aria-labelledby="pitch-speeds-heading">
    <span className="compare-section-label">Statcast{commonCutoff && " / Snapshot through " + commonCutoff}</span>
    <h2 id="pitch-speeds-heading">Pitch speeds faced</h2>
    <p>Each bar runs from the 10th to the 90th percentile of pitch release speed in mph.
      The dot marks the median across pitch types.</p>
    {rows.map(({ entity, low, median, high, ordered, range }, index) =>
      <div className={styles.row} key={entity.slug} role="group" aria-label={entity.name}>
        <div className={styles.profile}>
          <strong><span>{index === 0 ? "A" : "B"}</span> {entity.name}</strong>
          <small>{sample(entity)}{!commonCutoff && entity.asOf && " / Snapshot through " + entity.asOf}</small>
        </div>
        <div className={styles.values}>
          <span>P10 <b>{reading(low)}</b></span>
          <span>Median <b>{reading(median)}</b></span>
          <span>P90 <b>{reading(high)}</b></span>
        </div>
        <div className={styles.span}>Span <strong>{range ? (range.high - range.low).toFixed(1) + " mph" : "Unavailable"}</strong></div>
        {!ordered && <small className={styles.warning}>Published percentiles are out of order.</small>}
        {range && <div className={styles.track} aria-hidden="true">
          <div className={styles.band} style={{ left: position(range.low), width: ((range.high - range.low) / step * 20) + "%" }} />
          {median !== null && <div className={styles.dot} style={{ left: position(median) }} />}
        </div>}
      </div>
    )}
    {ranges.length > 0 && <div className={styles.axis} aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map(i => <span key={i}>{start + i * step}</span>)}
    </div>}
    <details>
      <summary>Method and sources</summary>
      <p>Span is P90 minus P10 using the published speeds rounded to 0.1 mph. The slowest and fastest pitches can fall outside this interval.
        These percentiles describe pitches each batter faced. The table below ranks batters separately.</p>
      <p>{floor && floor === eligibility(b) && "Atlas eligibility requires a " + floor + ". "}
        Pitch totals include all pitches faced. Speed percentiles exclude missing readings.
        The atlas does not report how many speeds were recorded. The cutoff is the latest game date in the snapshot.</p>
      <a href={sourceHref}>Batter atlas JSON</a>{" / "}
      <a href="https://baseballsavant.mlb.com/csv-docs">Statcast field definitions</a>
    </details>
  </section>;
}
