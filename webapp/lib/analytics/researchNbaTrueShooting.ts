import type { ResearchAnalysis, ResearchField, ResearchRow } from "./researchTypes";

type Cell = { n: number | null; ts_pct: number | null; insufficient: boolean };
type Split = { delta_ts_pct: number | null } & Record<string, Cell | number | null>;
type Player = {
  player_name: string;
  total_games: number | null;
  context_sensitivity_score: number | null;
  overall_ts_pct: number | null;
  splits: Record<string, Split>;
};
export type ShootingContextSource = {
  method: { players: string; cell_min_games: number };
  coverage: { seasons: string[] };
  players: Player[];
};

export const contexts = [
  { name: "Opponent tier", key: "defense", source: "opp_def_tier", gap: "Top minus bottom 10",
    sides: [["top10_def", "Top 10"], ["bottom10_def", "Bottom 10"]] },
  { name: "Venue", key: "home", source: "home_away", gap: "Home minus away",
    sides: [["home", "Home"], ["away", "Away"]] },
  { name: "Team schedule", key: "rest", source: "rest", gap: "1 vs 2+ days apart",
    sides: [["b2b", "1 day apart"], ["rest2plus", "2+ days apart"]] },
] as const;

const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;
const count = (v: unknown) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : null;
const field = (key: string, label: string, unit: ResearchField["unit"]): ResearchField =>
  ({ key, label, unit, digits: unit === "number" ? 0 : 2 });
const fields = [
  field("largest_abs_gap", "Largest absolute gap", "pp"),
  ...contexts.map(c => field(c.key + "_gap", c.gap, "pp")),
  field("mean_abs_gap", "Mean absolute gap", "pp"), field("overall_ts", "Overall TS%", "percent"),
  ...contexts.map(c => field(c.key + "_min_n", c.name + " min games", "number")),
  field("games", "Games", "number"),
  ...contexts.flatMap(c => c.sides.flatMap(([key, label]) => [
    field(key + "_ts", label + " TS%", "percent"), field(key + "_n", label + " games", "number"),
  ])),
];

function playerRow(player: Player, i: number, floor: number): ResearchRow {
  const prefix = `players[${i}]`;
  const sourcePaths = ["player_name", "total_games", "overall_ts_pct", "context_sensitivity_score"].map(k => `${prefix}.${k}`);
  const values: ResearchRow["values"] = {
    games: count(player.total_games), mean_abs_gap: finite(player.context_sensitivity_score),
    overall_ts: finite(player.overall_ts_pct),
  };
  for (const c of contexts) {
    const split = player.splits?.[c.source];
    const path = `${prefix}.splits.${c.source}`;
    const [a, b] = c.sides.map(([key]) => {
      const raw = split?.[key];
      const cell = typeof raw === "object" ? raw : null;
      const games = count(cell?.n);
      const rate = games !== null && games >= floor && cell?.insufficient === false ? finite(cell.ts_pct) : null;
      values[key + "_n"] = games;
      values[key + "_ts"] = rate;
      if (cell) sourcePaths.push(`${path}.${key}.ts_pct`, `${path}.${key}.n`, `${path}.${key}.insufficient`);
      return { games, rate };
    });
    values[c.key + "_gap"] = a.rate !== null && b.rate !== null ? finite(split?.delta_ts_pct) : null;
    values[c.key + "_min_n"] = a.games === null || b.games === null ? null : Math.min(a.games, b.games);
    if (split && "delta_ts_pct" in split) sourcePaths.push(path + ".delta_ts_pct");
  }
  const gaps = contexts.map(c => values[c.key + "_gap"]);
  const largest = gaps.every(v => v !== null) ? Math.max(...gaps.map(Math.abs)) : null;
  values.largest_abs_gap = largest;
  const widest = contexts.filter((_, index) => largest !== null && Math.abs(gaps[index]!) === largest);
  const group = largest === null ? "Incomplete" : widest.length > 1 ? "Tie" : widest[0].name;
  const detail = largest === null ? "A widest split requires all three gaps."
    : `${widest.map(c => c.name).join(" and ")} ${widest.length > 1 ? "tie for the widest gap" : "has the widest gap"}.`;
  return {
    id: `context-${i}`, label: player.player_name, group, values, sourcePaths,
    note: `${detail} Team schedule compares games one calendar day apart with games at least two days apart. Each team-season's first observed game has no prior date.`,
  };
}

export function trueShootingResearch(source: ShootingContextSource): ResearchAnalysis {
  const rows = source.players.map((player, i) => playerRow(player, i, source.method.cell_min_games));
  const totals = [...contexts.map(c => c.name), "Tie", "Incomplete"].flatMap(label => {
    const n = rows.filter(row => row.group === label).length;
    return n ? [`${label} (${n})`] : [];
  });
  return {
    id: "nba-context-ts-dominant-gap", title: "Which observed context has the widest TS% gap?",
    sport: "nba", category: "Player context", source: "ctx_player_splits", status: "Descriptive subset", novelty: "Derived analysis",
    description: `We grouped ${rows.length} players by their widest true shooting split across ${totals.join(", ")}. Inspect a player to compare both rates and game counts.`,
    scope: `${source.method.players}. Published source seasons (pooled): ${source.coverage.seasons.join(", ")}. Each rate requires ${source.method.cell_min_games} player-games. Opponent tiers use points allowed per game within each season and omit the middle teams.`,
    caveat: "A two-day gap between team games leaves one day off. The schedule cannot measure individual rest. Samples overlap and differ in size, role and shot mix. Selecting the largest observed gap can amplify noise.",
    formula: "TS% = points / (2 x (FGA + 0.44 x FTA)) using totals on each side. Widest = max(abs(tier gap), abs(venue gap), abs(schedule gap)).",
    interpretation: "Each gap subtracts the second rate from the first in percentage points. Compare top 10 with bottom 10 defenses, home with away and consecutive team game dates with dates at least two days apart. Game counts describe coverage. Shot attempts determine the rates.",
    fields, rows,
    bindings: contexts.map(c => ({
      operand: c.name === "Opponent tier" ? "tier gap" : c.name === "Venue" ? "venue gap" : "schedule gap",
      valueKey: c.key + "_gap", label: c.gap, sourcePath: `players[].splits.${c.source}.delta_ts_pct`,
    })),
    references: [
      { title: "NBA Stats glossary", url: "https://www.nba.com/stats/help/glossary" },
      { title: "NBA schedule and back-to-backs", url: "https://www.nba.com/pacers/news/ten-takeaways-from-the-pacers-2025-26-schedule" },
    ],
  };
}
