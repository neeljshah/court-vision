import type { ComparisonEntity } from "@/lib/analytics/comparisonData";
import { soccerRecord } from "@/lib/analytics/soccerVenueComparison";
import styles from "./SoccerRecordComparison.module.css";

const outcomes = [
  ["wins", "Wins"], ["draws", "Draws"], ["losses", "Losses"], ["points", "Points"],
] as const;

type Props = { a: ComparisonEntity; b: ComparisonEntity; sourceHref: string; computedAt: string };

export function SoccerRecordComparison({ a, b, sourceHref, computedAt }: Props) {
  const clubs = [a, b].map(team => ({ team, record: soccerRecord(team) }));
  if (clubs.every(club => !club.record)) return null;

  return <section className="soccer-venue-comparison" aria-labelledby="soccer-record-title">
    <span className="compare-section-label">Soccer / All venues</span>
    <h2 id="soccer-record-title">Results over 10 prior matches</h2>
    <p className="soccer-venue-intro">
      Each record covers the 10 matches before that club&apos;s latest recorded match.
      Dates can differ between clubs and span seasons.
    </p>
    <table className={styles.records} aria-labelledby="soccer-record-title">
      <thead>
        <tr><th scope="col">Result</th>{clubs.map(({ team }) => <th key={team.slug} scope="col">{team.name}</th>)}</tr>
      </thead>
      <tbody>
        {outcomes.map(([field, label]) => <tr key={field}>
          <th scope="row">{label}</th>
          {clubs.map(({ team, record }) => <td key={team.slug}>
            {record ? <>
              {record[field]}
              {field !== "points" && <span className={styles.track} aria-hidden="true">
                <span style={{ width: `${record[field] * 10}%` }} />
              </span>}
            </> : <span className={styles.missing}>Unavailable</span>}
          </td>)}
        </tr>)}
      </tbody>
    </table>
    <div className="soccer-venue-meta">
      <p>Calculated from win rate and points per game. Bars show counts out of 10.</p>
      <details>
        <summary>How the record is calculated</summary>
        <p>Multiply each club&apos;s win rate and points per game by 10 to get wins and total points.
          Each win earns 3 points, so the remaining points count draws. The other matches are losses.</p>
        {clubs.map(({ team, record }) => <p key={team.slug}>
          <strong>{team.name}</strong>{" / "}
          {record ? `${record.wins * 10}% win rate and ${(record.points / 10).toFixed(1)} points per game`
            : "The published inputs do not support a ten-match record."}
        </p>)}
        <p>The atlas pools six divisions. It omits club match dates and result order.
          The snapshot was calculated on <time dateTime={computedAt}>{computedAt.slice(0, 10)}</time>.
          The separate home and away figures below use different matches.</p>
        <a href={sourceHref} target="_blank" rel="noreferrer">Soccer atlas (JSON)</a>{" / "}
        <a href="https://github.com/neeljshah/court-vision/blob/14ea0339f74067b38768c13aa09cbff5f743f792/scripts/platformkit/intel_validation/soccer_team_form_asof_claims.py#L89-L141" target="_blank" rel="noreferrer">Scoring and match selection</a>
      </details>
    </div>
  </section>;
}
