import { field, type SourceRow } from "./labHelpers";
import { buildLineupSynergyLabDataset } from "./labLineupSynergy";
import type { ResearchAnalysis, ResearchRow } from "./researchTypes";

export type LineupSource = { top: SourceRow[]; bottom: SourceRow[]; season?: string; n_qualified?: number };

function compareSigns(expected: number | null, observed: number | null) {
  if (expected === null || observed === null) return { sign: "Missing rate", reversal: null };
  if (expected === 0 || observed === 0) return { sign: "Zero endpoint", reversal: 0 };
  if (expected < 0 && observed > 0) return { sign: "Negative to positive", reversal: 1 };
  if (expected > 0 && observed < 0) return { sign: "Positive to negative", reversal: 1 };
  return { sign: expected > 0 ? "Both positive" : "Both negative", reversal: 0 };
}

/** Keep the Lab's team lookup, minutes and source rates, and the research page's five-name labels and row IDs. */
export function buildNbaLineupResearch(
  source: LineupSource, teams?: { players?: unknown }, atlas?: { entries?: unknown },
): ResearchAnalysis {
  const lab = buildLineupSynergyLabDataset(source, teams, atlas);
  const rows: ResearchRow[] = [];
  for (const list of ["top", "bottom"] as const) {
    source[list].forEach((entry, index) => {
      const profile = lab.rows[rows.length];
      const { net_per48: observed, expected_net_per48: expected, synergy_residual: residual, min, n_games, minutes_per_game } = profile.values;
      const { sign, reversal } = compareSigns(expected, observed);
      const group = residual === null ? "Missing residual" : residual === 0 ? "Zero residual"
        : residual > 0 ? "Positive residuals" : "Negative residuals";
      rows.push({
        id: `lineup-${rows.length}`, group, label: (entry.members as string[]).join(" / "),
        lineup: { selection: profile.label, sign }, definition: profile.definition,
        values: {
          reversal, residual, observed, expected, minutes: min !== null && min >= 0 ? min : null,
          games: n_games, minutes_per_game,
        },
        note: `Expected to observed net points per 48 minutes: ${sign}. ${profile.note}`,
        sourcePaths: [
          ...["members", "team_id", "rank", "expected_net_per48", "net_per48", "synergy_residual", "min", "n_games"]
            .map(key => `${list}[${index}].${key}`),
          "season", "n_qualified",
        ],
      });
    });
  }

  return {
    id: "nba-lineup-expectation-reversals", title: "When does a lineup reverse its player baseline?",
    sport: "nba", category: "Lineup support", source: lab.source, status: "Descriptive subset", novelty: "Derived analysis",
    description: "Compare a five-player lineup's observed point differential with the sum of its players' individual on/off contributions. Both rates use 48 minutes.",
    rows, scope: lab.scope, asOf: lab.publishedAsOf?.date,
    populationDefinition: {
      status: "unpublished", tableGroupLabel: "Residual sign",
      reason: `${lab.scope} The source selects the largest and smallest residuals. These counts cannot estimate how often all qualifying lineups crossed zero.`,
    },
    fields: [
      field("reversal", "Crossed zero (1 = yes)", "number", 0), field("residual", "Residual / 48 min"),
      field("observed", "Observed net / 48 min"), field("expected", "Expected net / 48 min"),
      field("minutes", "Minutes", "number", 1), field("games", "Games", "number", 0),
      field("minutes_per_game", "Minutes per game"),
    ],
    formula: "A crossing requires opposite signs for the published expected and observed rates. A zero endpoint counts as no crossing. A missing rate leaves the result blank. Residual = observed minus expected before rounding. All three are rounded separately. Minutes per game divides published minutes by recorded games.",
    interpretation: "A positive residual means the lineup exceeded its baseline. Both rates can still be negative. The two signs compare a baseline with an observation in the same season, without a time sequence.",
    caveat: "Some lineups played only about 100 minutes. Teammates and roles affect the baseline, and opponents are unadjusted. The results cannot isolate lineup chemistry. The source date marks file generation. Exact game dates are unavailable.",
    references: [
      { title: "NBA glossary of plus-minus and net rating", url: "https://www.nba.com/stats/help/glossary" },
      { title: "NBA lineup statistics", url: "https://www.nba.com/stats/lineups/traditional" },
    ],
  };
}
