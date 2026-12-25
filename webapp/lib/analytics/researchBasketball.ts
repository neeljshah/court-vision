import { buildMatchupResearch } from "./researchNbaMatchups";
import { field as f, snapshot, type SourceRow } from "./labHelpers";
import type { ResearchAnalysis, ResearchReference } from "./researchTypes";
import { buildNbaFormCoverage } from "./nbaFormCoverage";
import { NBA_FORM_FIELDS, buildNbaFormRows } from "./nbaFormEndpoints";
import { buildNbaScheduleRows } from "./nbaSchedule";
import { buildNbaLineupResearch, type LineupSource } from "./researchNbaLineups";
import { buildNbaRimResearch, type RimSource } from "./researchNbaRim";
import { buildNbaQuarterShifts, type QuarterShiftSource } from "./researchNbaQuarterShifts";
import { buildNbaVariabilityResearch, type NbaVariabilitySource } from "./researchNbaVariability";

const NBA: ResearchReference[] = [
  { title: "NBA Stats glossary", url: "https://www.nba.com/stats/help/glossary" },
  { title: "NBA statistical minimums", url: "https://www.nba.com/stats/help/statminimums" },
];
const analysis = (base: Omit<ResearchAnalysis, "sport" | "references" | "novelty">): ResearchAnalysis => ({
  ...base, sport: "nba", references: NBA, novelty: "Derived analysis",
});

export function basketballResearch(): ResearchAnalysis[] {
  const consistency = buildNbaVariabilityResearch(snapshot<NbaVariabilitySource>("nba_consistency_profiles"));

  const rim = buildNbaRimResearch(snapshot<RimSource>("rim_deterrence"));

  const q4 = buildNbaQuarterShifts(snapshot<QuarterShiftSource>("nba_q4_shift"));

  const form = snapshot<{ methodology: { window_games: number }; input_coverage: { movers_eligible: number }; top_movers_risers: SourceRow[]; top_movers_fallers: SourceRow[] }>("nba_form_curves");
  const formRows = buildNbaFormRows(form);

  const schedule = snapshot<{ per_team_season_frequencies: SourceRow[] }>("schedule_density");
  const scheduleRows = buildNbaScheduleRows(schedule.per_team_season_frequencies);
  const seasons = [...new Set(scheduleRows.map(r => r.group))].sort();
  const scheduleFields = [
    f("compression", "Equal-weight compression index", "percent"),
    f("b2b", "Back-to-back frequency", "percent"), f("three_in_four", "3-in-4 frequency", "percent"),
    f("four_in_six", "4-in-6 frequency", "percent"), f("games", "Team games", "number", 0),
    f("b2b_games", "Back-to-back games", "number", 0), f("games_3in4", "3-in-4 games", "number", 0),
    f("games_4in6", "4-in-6 games", "number", 0),
  ];

  const teamAtlas = snapshot<{ entries: { entity: string; key_numbers: { team_full_name: string } }[] }>("atlas_nba_teams_manifest");
  const teamNames = new Map(teamAtlas.entries.map(entry => [entry.entity, entry.key_numbers.team_full_name]));

  return [
    consistency,
    buildNbaLineupResearch(snapshot<LineupSource>("lineup_synergy"), snapshot("ctx_lineup_proxy"), teamAtlas),
    rim,
    q4,
    analysis({ id: "nba-form-endpoint-elasticity", title: "How large is endpoint form movement?", category: "Player trends", source: "nba_form_curves", description: "Compares the published endpoint composites with calendar separation, qualifying minutes, and the source-reported change.", scope: `Published 15 largest risers and 15 largest fallers from ${form.input_coverage.movers_eligible} eligible movers, pooled 2023-24 through 2025-26.`, caveat: "Endpoint dates are the end dates of retained windows, not the full observation period. Calendar separation can include offseason or injury gaps; qualifying games and minutes cover all games meeting the source floor. Endpoint windows can overlap. Raw box composites do not adjust for role or opponent, and this is not a forecast.", status: "Descriptive subset", fields: NBA_FORM_FIELDS, rows: formRows, formCoverage: buildNbaFormCoverage(form), formula: "Recomputed endpoint change = last - first, using the published rounded composites. Relative endpoint change = (last - first) / abs(first). Published endpoint change copies source delta, rounded separately; it can differ from the recomputation. Days between window ends = last_date - first_date in UTC calendar days. Qualifying minutes copies qual_minutes.", interpretation: "Read change alongside its time separation and qualifying-game support. The same endpoint change can span very different calendar periods. Separate rounding of source delta and endpoint composites can cause small differences; neither measure establishes a current streak or a per-day improvement rate." }),
    analysis({
      id: "nba-schedule-compression-profile", title: "Which schedules concentrate compressed stretches?",
      category: "Schedule context", source: "schedule_density", status: "Experimental descriptive",
      description: "Compare recorded games, counts and frequencies for three overlapping schedule patterns by team and season.",
      scope: `${scheduleRows.length} team-seasons across ${seasons.join(", ")}. Each has at least 20 recorded games. The source gives no cutoff date.`,
      caveat: "A game can qualify for multiple counts. Do not add them. The index is not a share of distinct games. Equal weights are a presentation choice. Missing games can change which stretches qualify. These counts cannot establish fatigue or its effect on performance.",
      fields: scheduleFields, rows: scheduleRows,
      formula: "Each frequency divides the category count by recorded team games that season. The source rounds each share to three decimals. Equal-weight compression index = (back-to-back frequency + 3-in-4 frequency + 4-in-6 frequency) / 3.",
      interpretation: "A back-to-back counts the second game on consecutive days. The other counts mark games that end stretches of at least three games in four calendar days or four games in six. Each window includes the game being counted and stays within one season.",
    }),
    buildMatchupResearch(snapshot("nba_matchup_grid"), teamNames),
  ];
}
