import type { RimSeason } from "@/lib/analytics/researchNbaRim";
import styles from "./NbaRimSeasons.module.css";

type Props = {
  seasons: RimSeason[];
  group: string;
  query: string;
  onFilter: (season: string, query: string) => void;
};

export function NbaRimSeasons({ seasons, group, query, onFilter }: Props) {
  return <section className={styles.panel} aria-label="Opponent rim changes by season">
    <h3>How often were both measures lower?</h3>
    <p>Compare rim shot share and effective field goal percentage (eFG%) with the player on court versus off.
      Select a count to filter the table and CSV. These totals always cover the full published lists.</p>
    <div className={styles.cards}>
      {seasons.map(s => (
        <article key={s.season} aria-label={`${s.season} rim changes`}>
          <h4>{s.season}</h4>
          <p>{s.selected} selected {s.qualified === null ? "(qualifier count unavailable)" : `of ${s.qualified} qualifiers`}</p>
          {([["Both lower", s.both], ["Lower share, higher eFG%", s.mixed]] as const).map(([label, count]) => {
            const active = group === s.season && query === label;
            return <button type="button" key={label} aria-pressed={active} disabled={!count}
              aria-label={`${label}, ${count} of ${s.selected} in ${s.season}`}
              onClick={() => onFilter(s.season, active ? "" : label)}>
              <span>{label}</span><strong>{count}</strong>
              <span className={styles.track} aria-hidden="true">
                <span style={{ width: `${s.selected ? count / s.selected * 100 : 0}%` }} />
              </span>
            </button>;
          })}
          {s.mixed > 0 && <p>In {s.mixedPositive} of the {s.mixed} mixed cases, the drop in rim share outweighed the rise in rim eFG%, leaving a positive index.</p>}
          {s.unchanged > 0 && <p>At least one zero difference in {s.unchanged} entries.</p>}
          {s.higherShare > 0 && <p>Higher share with a nonzero eFG% change in {s.higherShare} entries.</p>}
          {s.missing > 0 && <p>Missing one or both differences in {s.missing} entries.</p>}
        </article>
      ))}
    </div>
  </section>;
}
