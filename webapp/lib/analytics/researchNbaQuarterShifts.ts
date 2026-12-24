import { field, type SourceRow } from "./labHelpers";
import type { ResearchAnalysis, ResearchRow } from "./researchTypes";

export type QuarterShiftSource = {
  observation_window: { n_games: number; seasons: string };
  n_considered: number;
  n_qualified: number;
  floors: string;
  pts_shift: { top_risers: SourceRow[]; top_fallers: SourceRow[] };
  reb_shift: { top_risers: SourceRow[] };
  ast_shift: { top_risers: SourceRow[] };
};

const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;

export function buildNbaQuarterShifts(source: QuarterShiftSource): ResearchAnalysis {
  const rows: ResearchRow[] = [];
  function addList(key: string, group: string, list: string, selected: SourceRow[], offset = 0) {
    selected.forEach((entry, i) => {
      const prefix = `${key}_shift.${list}[${i}]`;
      const early = finite(entry[`q13_${key}_per36`]);
      const late = finite(entry[`q4_${key}_per36`]);
      const published = finite(entry.shift);
      const delta = early === null || late === null ? null : Number((late - early).toFixed(2));
      const relative = delta === null || early === null || early === 0 ? null : finite(delta / Math.abs(early));
      const games = finite(entry.q4_games);
      const selection = list === "top_fallers" ? "decreases" : "increases";
      const rounding = published !== null && delta !== null && published !== delta
        ? " The published change differs from the subtraction of the rounded rates." : "";
      rows.push({
        // Existing links index the two scoring lists together. Source indices restart in each list.
        id: `${key}-${offset + i}`, group,
        label: typeof entry.player_name === "string" && entry.player_name.trim() ? entry.player_name : "Name unavailable",
        values: {
          relative_shift: relative, published_shift: published, shift: finite(delta), q4_rate: late, early_rate: early,
          q4_games: games !== null && Number.isSafeInteger(games) && games >= 0 ? games : null,
        },
        note: `${group} ${selection}. The source selects players by change per 36 minutes. CourtVision calculates the percentage separately.${rounding}`,
        sourcePaths: ["player_name", "shift", `q4_${key}_per36`, `q13_${key}_per36`, "q4_games"]
          .map(name => `${prefix}.${name}`),
      });
    });
  }
  const { pts_shift, reb_shift, ast_shift, observation_window } = source;
  addList("pts", "Scoring", "top_risers", pts_shift.top_risers);
  addList("pts", "Scoring", "top_fallers", pts_shift.top_fallers, pts_shift.top_risers.length);
  addList("reb", "Rebounding", "top_risers", reb_shift.top_risers);
  addList("ast", "Playmaking", "top_risers", ast_shift.top_risers);

  const floors = source.floors === "q4_games>=25 and q13_min>=100 and q4_min>=25"
    ? "At least 25 Q4 appearances, 100 minutes across Q1-Q3 and 25 Q4 minutes were required."
    : source.floors;
  return {
    id: "nba-q4-role-redistribution", title: "How large is the fourth-quarter role shift?",
    sport: "nba", category: "Game phase", source: "nba_q4_shift", status: "Descriptive subset", novelty: "Derived analysis",
    description: `Compare fourth-quarter rates with the first three quarters per 36 minutes. The source lists ${pts_shift.top_risers.length} scoring increases and ${pts_shift.top_fallers.length} decreases, plus ${reb_shift.top_risers.length} rebound and ${ast_shift.top_risers.length} assist increases. A player can appear in multiple lists.`,
    populationDefinition: {
      status: "unpublished", tableGroupLabel: "Statistic",
      reason: `The table shows selected changes from ${source.n_qualified} qualifying players in source order. Points, rebounds and assists use different units. Recalculated changes and percentages use the rounded rates.`,
    },
    scope: `${observation_window.n_games.toLocaleString("en-US")} games with Q4 records (${observation_window.seasons}). ${source.n_qualified} of ${source.n_considered} players qualified. ${floors} The source gives no exact game cutoff.`,
    caveat: "Only selected extremes are available. Earlier quarters can be missing. A player's two rates may cover different games. Lineups and lopsided scores affect playing time. This split has no score or late-clock filter and cannot establish clutch skill.",
    fields: [
      field("relative_shift", "Relative change", "percent"),
      field("published_shift", "Published change / 36"), field("shift", "Recalculated change / 36"),
      field("q4_rate", "Q4 rate / 36"), field("early_rate", "Q1-Q3 rate / 36"), field("q4_games", "Q4 appearances", "number", 0),
    ],
    rows,
    formula: "For each period, rate = 36 x total / minutes played. The source subtracts the unrounded Q1-Q3 rate from the unrounded Q4 rate, then rounds the change. Subtracting the displayed rates can differ by 0.01. Relative change divides the difference between the displayed rates by the absolute Q1-Q3 rate and is unavailable for a zero baseline.",
    interpretation: "Scoring counts points, rebounding counts rebounds and playmaking counts assists. Positive changes mean a higher rate in Q4. A small earlier rate can produce a large percentage change. Q4 appearances count games with playing time in the fourth quarter.",
    references: [
      { title: "NBA player statistics by quarter", url: "https://www.nba.com/stats/players/traditional" },
      { title: "NBA definition of clutch time", url: "https://www.nba.com/cavaliers/news/features-darius-garland-clutch-250219" },
    ],
  };
}
