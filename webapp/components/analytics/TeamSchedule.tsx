import Link from "next/link";
import type { CSSProperties } from "react";
import density from "@/public/data/showcase/schedule_density.json";
import { buildNbaScheduleRows } from "@/lib/analytics/nbaSchedule";
import { scheduleFatigueNotice } from "@/lib/analytics/dataIntegrity";
import { DataIntegrityNotice } from "./DataIntegrityNotice";
import { RowPlot } from "./novel/RowPlot";
import { Receipt } from "./Receipt";
import "./team-plots.css";

const schedules = buildNbaScheduleRows(density.per_team_season_frequencies);
const columns = [
  ["Back-to-back", "b2b_games", "b2b"],
  ["3 in 4", "games_3in4", "three_in_four"],
  ["4 in 6", "games_4in6", "four_in_six"],
] as const;
const cell: CSSProperties = { padding: "8px 0", textAlign: "center", lineHeight: 1.4 };
const secondary: CSSProperties = { display: "block", fontWeight: 400, fontSize: 12, color: "var(--ink-2)" };

/** This team's back-to-back share in each season, with the lowest, middle and highest of all teams. */
export function backToBackRange(team: string) {
  return schedules.filter(({ label, values }) => label === team && values.b2b !== null).map(({ group: season, values }) => {
    const league = schedules.filter((row) => row.group === season).flatMap(({ values: { b2b } }) => typeof b2b === "number" ? [b2b] : []).sort((a, b) => a - b);
    const half = league.length / 2, own = values.b2b as number;
    const games = schedules.filter((row) => row.group === season).map((row) => row.values.games as number);
    return {
      season, own, games: values.games as number, teams: league.length, low: league[0], high: league[league.length - 1],
      middle: (league[Math.ceil(half) - 1] + league[Math.floor(half)]) / 2, larger: league.filter((share) => share > own).length,
      fewestGames: Math.min(...games), mostGames: Math.max(...games),
    };
  }).sort((a, b) => b.season.localeCompare(a.season));
}
const everyShare = schedules.flatMap(({ values: { b2b } }) => typeof b2b === "number" ? [100 * b2b] : []);
// One axis for every team page, in steps of two percentage points.
const lowTick = Math.floor(Math.min(...everyShare) / 2) * 2;
const shareTicks = Array.from({ length: Math.ceil(Math.max(...everyShare) / 2) - lowTick / 2 + 1 }, (_, i) => lowTick + 2 * i);
const pct = (share: number) => `${(100 * share).toFixed(1)}%`;

function BackToBackPlot({ team }: { team: string }) {
  const seasons = backToBackRange(team), latest = seasons[0];
  if (!latest) return null;
  return <div className="team-plot"><RowPlot id={`back-to-back-${team.toLowerCase()}`}
    title={`In ${latest.season}, ${latest.larger || "none"} of the other ${latest.teams - 1} teams had a larger back-to-back share than ${team}`}
    axis={`Games on the second day of a back-to-back, share of games (the axis starts at ${lowTick}%, not at zero)`}
    ticks={shareTicks} tickText={(tick) => `${tick}%`} source="schedule_density.json"
    legend={[{ mark: "fill", text: team }, { mark: "ring", text: "Middle of all teams (median)" }, { mark: "band", text: "Lowest to highest team" }]}
    rows={seasons.map((row) => ({
      id: row.season, label: row.season, sub: `${row.games} games`, band: [100 * row.low, 100 * row.high],
      points: [{ value: 100 * row.middle, mark: "ring" }, { value: 100 * row.own }],
      text: <><strong>{pct(row.own)}</strong>; middle {pct(row.middle)}; all teams {pct(row.low)} to {pct(row.high)}</>,
    }))}
    caption={`${latest.teams} teams a season. The last season is incomplete for some teams: the file holds ${latest.fewestGames} to ${latest.mostGames} games a team in ${latest.season}. This counts games; it does not measure fatigue. Where the two marks meet, the dot lies over the ring.`} /></div>;
}

const unavailable = <><span aria-hidden="true">--</span><span className="sr-only">Unavailable</span></>;

export function TeamSchedule({ team, historicalSource }: { team?: string; historicalSource: string }) {
  const rows = schedules.filter(r => r.label === team).sort((a, b) => b.group.localeCompare(a.group));
  const query = rows.length ? `&q=${encodeURIComponent(rows[0].label)}` : "";
  const seasons = rows.map(r => r.group).reverse().join(", ");
  return <article aria-label="Schedule density by season" style={{
    background: "var(--paper-tint)", border: "1px solid var(--rule)", borderRadius: 10, padding: "14px 16px",
    color: "var(--ink-2)", fontSize: 13, lineHeight: 1.5, fontVariantNumeric: "tabular-nums",
  }}>
    <h3 style={{ fontSize: 17, color: "var(--ink)", margin: "0 0 6px" }}>Schedule density by season</h3>
    {rows.length ? <>
      <p>Each count and percentage uses the team's recorded games that season. A game can count in several columns.</p>
      <BackToBackPlot team={rows[0].label} />
      <table aria-label={`${team} schedule counts and shares`} style={{
        margin: "8px 0", width: "100%", borderCollapse: "collapse", tableLayout: "fixed", color: "var(--ink)",
      }}>
        <thead><tr>
          <th scope="col" style={{ ...cell, textAlign: "left" }}>Season</th>
          {columns.map(([title]) => <th scope="col" key={title} style={cell}>{title}</th>)}
        </tr></thead>
        <tbody>{rows.map(({ group, values }) => (
          <tr key={group} style={{ borderTop: "1px solid var(--rule)" }}>
            <th scope="row" style={{ ...cell, textAlign: "left" }}>
              {group}<span style={secondary}>{values.games} games</span>
            </th>
            {columns.map(([title, count, rate]) => {
              const share = values[rate];
              return <td style={cell} key={title}>
                <strong style={{ fontSize: 15 }}>{values[count] ?? unavailable}</strong>
                <span style={secondary}>{share === null ? unavailable : `${(share * 100).toFixed(1)}%`}</span>
              </td>;
            })}
          </tr>
        ))}</tbody>
      </table>
      <p>Back-to-backs count the second game on consecutive days. The other columns count games that
        finish stretches of at least three games in four calendar days or four in six.</p>
      <p style={{ marginTop: 6 }}>The source requires 20 recorded games per team and season and gives no cutoff date.
        Missing games can change which stretches qualify. These counts do not measure fatigue.</p>
    </> : <p>No verified schedule counts are available for this team.</p>}
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12 }}>
      {rows.length > 0 && <div style={{ maxWidth: "100%", minWidth: 0, padding: "10px 3px" }}>
        <Receipt sourceArtifact="scripts/platformkit/analytics_showcase/out/schedule_density.json"
          verdict="descriptive_only" label="Schedule density" value={team} dateKind="window"
          asOf={seasons} n={rows.length} corpus="team-seasons" />
      </div>}
      <Link href={`/analytics/research/nba-schedule-compression-profile/?view=table${query}`} prefetch={false}
        style={{ display: "inline-flex", alignItems: "center", minHeight: 44, fontWeight: 600 }}>Read analysis</Link>
    </div>
    <div style={{ borderTop: "1px solid var(--rule)", marginTop: 8, paddingTop: 12, fontWeight: 600 }}>ORtg estimate withheld</div>
    <DataIntegrityNotice notices={[scheduleFatigueNotice]} />
    <div style={{ padding: "10px 3px" }}>
      <Receipt sourceArtifact={historicalSource} verdict="descriptive_only" label="historical source" value="Historical Schedule Fatigue Tax" />
    </div>
  </article>;
}
