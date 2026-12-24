import Link from "next/link";
import type { CSSProperties } from "react";
import atlas from "@/public/data/showcase/atlas_nba_teams_manifest.json";
import grid from "@/public/data/showcase/nba_matchup_grid.json";
import load from "@/public/data/showcase/novel_load_bearing_index.json";
import { entityName, entrySlugs } from "@/lib/analytics/comparisonData";
import { nbaScoringExtremes } from "@/lib/analytics/nbaTeamMeetings";
import { joinedFindingTarget } from "@/lib/analytics/related";
import { Receipt } from "./Receipt";

type Props = { team?: string; source: string };
const entries = entrySlugs(atlas.entries);
const byCode = new Map(entries.map(({ entry, slug }) => [entry.entity, { name: entityName(entry), slug }]));
const panel: CSSProperties = {
  background: "var(--paper-tint)", border: "1px solid var(--rule)", borderRadius: 10, padding: "14px 16px",
  color: "var(--ink-2)", fontSize: 13, lineHeight: 1.5, fontVariantNumeric: "tabular-nums",
};
const heading: CSSProperties = { fontSize: 17, color: "var(--ink)", margin: "0 0 6px" };
const group: CSSProperties = { marginTop: 10, paddingTop: 8, borderTop: "1px solid var(--rule)" };
const actions: CSSProperties = { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12 };
const link: CSSProperties = { display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 13, fontWeight: 600 };

// The legacy join stores only the first opponent at each extreme. Use the same
// public grid and reciprocal checks as Compare so every tied opponent survives.
export function TeamMatchups({ team, source }: Props) {
  const current = team && byCode.get(team);
  const range = current && source.endsWith("/nba_matchup_grid.json")
    ? nbaScoringExtremes(grid, team, entries.map(({ entry }) => entry.entity)) : null;
  return <article aria-label="Combined scoring by opponent" style={panel}>
    <h3 style={heading}>Combined scoring by opponent</h3>
    {current && range ? <>
      <p>Average combined points per game against each of {range.count} opponents.
        Each pairing has at least {range.minimum} recorded meetings.</p>
      {range.groups.map(({ label, total, pairs }) => (
        <section aria-label={label} key={label} style={group}>
          <h4 style={{ ...heading, fontSize: 15, margin: 0 }}>{label} <strong>{total.toFixed(2)}</strong></h4>
          {pairs.length > 1 && <p>Tied at the published precision.</p>}
          {pairs.map(pair => {
            const other = byCode.get(pair.b)!;
            return <div key={pair.b} style={{ ...actions, justifyContent: "space-between", columnGap: 14, rowGap: 0 }}>
              <Link style={link} prefetch={false}
                href={`/analytics/compare/?pack=nba_teams&a=${current.slug}&b=${other.slug}`}>
                Compare with {other.name}
              </Link>
              <span>{pair.games} meetings</span>
            </div>;
          })}
        </section>
      ))}
      <p style={group}>{range.seasons ? `The grid pools ${range.seasons}.` : "Grid seasons unavailable."}{" "}
        {range.cutoff ? `Its latest game was on ${range.cutoff}.` : "Grid cutoff unavailable."} Dates for individual pairs are unpublished.</p>
      <p style={{ marginTop: 6 }}>Home and away games are combined. These historical averages make no adjustment
        for opponent strength or roster changes and do not predict future scores.</p>
      <div style={actions}>
        <div style={{ padding: "10px 3px" }}>
          <Receipt sourceArtifact={source} verdict="descriptive_only" label="Matchup grid"
            n={range.count} corpus="opponents" asOf={range.cutoff} />
        </div>
        <Link style={link} prefetch={false} href="/analytics/research/nba-opponent-total-range/">Explore scoring ranges</Link>
      </div>
    </> : <p>Scoring extremes are unavailable without verified totals for every opponent.</p>}
  </article>;
}

function signed(value: unknown, probability = false) {
  if (typeof value !== "number" || !Number.isFinite(value) || (probability && Math.abs(value) > 1)) return "Unavailable";
  const sign = value > 0 ? "+" : "";
  return sign + (probability ? `${(100 * value).toFixed(2)} percentage points` : value.toFixed(3));
}

export function TeamPlayerComparisons({ team, source }: Props) {
  const rows = load.results.filter(row => row.team === team);
  const row = rows.length === 1 && source.endsWith("/novel_load_bearing_index.json") ? rows[0] : null;
  const model = row?.estimator_a_elo_onoff;
  const observed = row?.estimator_b_raw_withwithout;
  const target = joinedFindingTarget(source);
  const period = load.as_of?.estimator_a;
  return <article aria-label="Load-Bearing Index" style={panel}>
    <h3 style={heading}>Load-Bearing Index</h3>
    {row ? <>
      <p>The two methods use different seasons and measure different things.{" "}
        {row.agreement_same_player === true ? "They selected the same player." :
          row.agreement_same_player === false ? "They selected different players." : "Player agreement is unavailable."}</p>
      <section style={group} aria-label="Elo model">
        <h4 style={{ ...heading, fontSize: 15 }}>Elo model / {model?.player_name || "Player unavailable"}</h4>
        <p>{period === "2024-25 (Elo end-of-season) x 2024_25 on/off slice"
          ? "2024-25 season-end Elo and 2024-25 on/off data" : period || "Period unavailable"}</p>
        <p>Modeled win probability difference <strong>{signed(model?.delta_winprob, true)}</strong></p>
        <p style={{ marginTop: 4 }}>The model converts the team's highest qualifying on/off net rating difference
          ({signed(model?.on_off_net_rating_delta)}) to Elo and subtracts it from the team rating. The difference
          is the original win probability minus the revised one against an average opponent on a neutral court. This assumes the whole lineup
          difference belongs to one player and can overstate individual value.</p>
      </section>
      <section style={group} aria-label="Observed team results">
        <h4 style={{ ...heading, fontSize: 15 }}>Observed results / {observed?.player_name || "Player unavailable"}</h4>
        <p>{load.as_of?.estimator_b || "Period unavailable"}</p>
        <p>Team win-rate difference <strong>{signed(observed?.delta_win_rate, true)}</strong></p>
        <p>{observed && Number.isSafeInteger(observed.n_active) && observed.n_active > 0 &&
          Number.isSafeInteger(observed.n_missed) && observed.n_missed > 0
          ? `${observed.n_active} games played and ${observed.n_missed} missed between the player's first and last appearances for this team.`
          : "Appearance counts unavailable."}</p>
        <p style={{ marginTop: 4 }}>For each qualifying player, the source subtracts the team's win rate in missed games
          from its win rate when the player appeared. It selects the highest result. A negative difference can be larger in magnitude.</p>
      </section>
      <p style={group}>Lineups, injuries, rest and opponents can differ. Neither method isolates a player's impact
        or ranks players by importance.</p>
      <div style={actions}>
        <div style={{ padding: "10px 3px" }}>
          <Receipt sourceArtifact={source} verdict="descriptive_only" label="Load-Bearing Index" value={`${team} player selections`} />
        </div>
        {target && <Link style={link} prefetch={false} href={target.href}>Read analysis</Link>}
      </div>
    </> : <p>Player comparisons are unavailable for this team.</p>}
  </article>;
}
