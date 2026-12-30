// The five highest profiles on three measures of a group, each with its sample. Read from the same manifest as the table.
import Link from "next/link";
import { atlasFieldDefinition } from "@/lib/analytics/atlasFieldDefinitions";
import { formatMetric } from "@/lib/analytics/comparisonData";
import { leaders, sampleLine, type GuideEntry } from "./packGuides";

const MEASURES: Record<string, string[]> = {
  nba_players: ["career_pts_per36", "career_reb_per36", "career_ast_per36"],
  nba_teams: ["ppg_latest_season", "pace_proxy_latest_season", "top_contributor_pra_per36"],
  mlb_batters: ["avg_exit_velo", "exit_velo_p90", "avg_estimated_woba_on_contact"],
  soccer: ["ppg_l10", "gd_l10", "clean_sheet_rate_season"],
  tennis: ["hard_wr_career", "clay_wr_career", "grass_wr_career"],
};
const SAMPLED = new Set(["nba_players", "mlb_batters"]); // the other groups publish no sample that differs between profiles

export function PackLeaders({ pack, profiles, nameFor }: { pack: string; profiles: Array<{ slug: string; entry: GuideEntry }>; nameFor: (entry: Pick<GuideEntry, "entity" | "key_numbers">) => string }) {
  if (!MEASURES[pack]) return null;
  return <div className="pl-leaders">
    <h3>Highest five on three measures</h3>
    <p>Highest is not best. A small sample reaches the top of a list more easily, and nothing here is adjusted for opponents or role.</p>
    <div>{MEASURES[pack].map((key) => {
      const { rows, ranked, tied } = leaders(profiles, key);
      return <section key={key} aria-label={`Highest five: ${atlasFieldDefinition(pack, key).label}`}>
        <h4>{atlasFieldDefinition(pack, key).label.replace(/, corpus seasons$/, "")}</h4>
        <ol>{rows.map((row) => <li key={row.slug}>
          <span>{row.rank}</span>
          <Link href={`/analytics/players/${pack}/${row.slug}`} prefetch={false}>{nameFor(row.entry)}</Link>
          <strong>{formatMetric(row.value, key)}</strong>
          {SAMPLED.has(pack) && <small>{sampleLine(pack, row.entry)}</small>}
        </li>)}</ol>
        <p>{ranked} ranked{tied ? `; ${tied} more ${tied === 1 ? "shares" : "share"} the last place shown` : ""}.</p>
      </section>;
    })}</div>
  </div>;
}
