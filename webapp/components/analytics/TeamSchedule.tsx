import Link from "next/link";
import type { CSSProperties } from "react";
import density from "@/public/data/showcase/schedule_density.json";
import { buildNbaScheduleRows } from "@/lib/analytics/nbaSchedule";
import { scheduleFatigueNotice } from "@/lib/analytics/dataIntegrity";
import { DataIntegrityNotice } from "./DataIntegrityNotice";
import { Receipt } from "./Receipt";

const schedules = buildNbaScheduleRows(density.per_team_season_frequencies);
const columns = [
  ["Back-to-back", "b2b_games", "b2b"],
  ["3 in 4", "games_3in4", "three_in_four"],
  ["4 in 6", "games_4in6", "four_in_six"],
] as const;
const cell: CSSProperties = { padding: "8px 0", textAlign: "center", lineHeight: 1.4 };
const secondary: CSSProperties = { display: "block", fontWeight: 400, fontSize: 12, color: "var(--ink-2)" };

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
