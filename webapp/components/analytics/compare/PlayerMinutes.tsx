import type { ComparisonEntity } from "@/lib/analytics/comparisonData";
import styles from "./PlayerMinutes.module.css";

const minutesFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function count(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function playingTime(entity: ComparisonEntity) {
  const total = entity.values.career_minutes;
  const minutes = typeof total === "number" && Number.isFinite(total) && total >= 0 ? total : null;
  const games = count(entity.values.career_games);
  const seasons = count(entity.values.seasons_played);
  const average = minutes && games ? minutes / games : null;
  return { entity, minutes, games, seasons, average };
}

export function PlayerMinutes({ a, b, sourceHref }: { a: ComparisonEntity; b: ComparisonEntity; sourceHref: string }) {
  const rows = [playingTime(a), playingTime(b)];
  const maximum = Math.max(48, ...rows.map(row => Math.ceil(row.average ?? 0)));
  const reference = { left: `${36 / maximum * 100}%` };
  const sharedDate = a.asOf && a.asOf === b.asOf ? a.asOf : null;
  const hasAverage = rows.some(row => row.average !== null);

  return <section className={styles.panel} aria-labelledby="player-minutes-title">
    <span className="compare-section-label">NBA player atlas{sharedDate && ` / Snapshot through ${sharedDate}`}</span>
    <h2 id="player-minutes-title">Minutes per recorded game</h2>
    <p>Compare each player&apos;s average playing time with the 36 minutes used to scale points, rebounds and assists below.</p>
    {rows.map(({ entity, minutes, games, seasons, average }, index) =>
      <div key={index} role="group" aria-label={entity.name} className={styles.row}>
        <strong>{entity.name}</strong>
        <b>{average === null ? "Unavailable" : `${minutesFormat.format(average)} min`}</b>
        <div className={styles.sample}>
          {minutes === null ? "Minutes unavailable" : `${minutesFormat.format(minutes)} minutes`}
          {" / "}{games === null ? "Games unavailable" : `${games} game${games === 1 ? "" : "s"}`}
          {" / "}{seasons === null ? "Seasons unavailable" : `${seasons} season${seasons === 1 ? "" : "s"}`}
          {!sharedDate && (entity.asOf ? ` / Snapshot through ${entity.asOf}` : " / Cutoff unavailable")}
        </div>
        {average !== null && <div className={styles.track} aria-hidden="true">
          <span style={{ width: `${average / maximum * 100}%`, background: index === 0 ? "var(--cv-blue)" : "var(--cv-text)" }} />
          <i style={reference} />
        </div>}
      </div>
    )}
    {hasAverage && <div className={styles.axis} aria-hidden="true">
      <span>0</span><b style={reference}>36</b><span>{maximum} min</span>
    </div>}
    <details>
      <summary>Method and sources</summary>
      <p>We divide total minutes, published to one decimal place, by the number of game rows with positive minutes across the available seasons.
        The cutoff is the latest game date in the dataset. Players may cover different dates and partial careers.</p>
      <p>This average adds context without changing percentile ranks.{hasAverage && " The vertical mark shows the 36-minute reference."}</p>
      <a href={sourceHref} target="_blank" rel="noreferrer">Player totals (JSON)</a>
      <a href="https://www.nba.com/stats/players/traditional?PerMode=Per36" target="_blank" rel="noreferrer">NBA per 36 stats</a>
    </details>
  </section>;
}
