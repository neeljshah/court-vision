// A rank in a card note is recomputed over the whole published table, never over the few profiles that have a note.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const DATA = join(process.cwd(), "public", "data"), NOTES = join(DATA, "insights", "entities");
type KN = Record<string, number | null>;
type Note = { one_liner: string; three_things: string[]; context_note: string };
const FILE: Record<string, string> = { nba_players: "nba", nba_teams: "nba_teams", mlb_batters: "mlb_batters", soccer: "soccer", tennis: "tennis" };
const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const note = (path: string) => json(join(NOTES, `${path}.json`)) as Note;
const lines = (n: Note) => [n.one_liner, ...n.three_things].join(" ");
const round = (v: number) => Number(v.toFixed(6));

// path, measure, direction, 1-based rank, how many share it, group size, words the note must contain
const RANKS: Array<[string, (k: KN) => number | null, "high" | "low", number, number, number, string]> = [
  ["nba_players/jamal_murray", (k) => k.career_fg3_pct, "high", 16, 1, 482, "16th-highest three-point rate among the 482 players"],
  ["nba_players/lauri_markkanen", (k) => k.career_ft_pct, "high", 17, 1, 482, "17th-highest mark among the 482 players"],
  ["nba_players/domantas_sabonis", (k) => k.career_reb_per36, "high", 10, 2, 482, "tied for the 10th-highest rebounding rate among the 482 players"],
  ["nba_players/damian_lillard", (k) => k.career_ft_pct, "high", 4, 1, 482, "fourth-highest among the 482 players"],
  ["nba_players/jarrett_allen", (k) => k.career_fg_pct, "high", 12, 1, 482, "12th-highest rate among the 482 players"],
  ["nba_players/walker_kessler", (k) => k.career_fg_pct! - (k.career_ft_pct ?? NaN), "high", 8, 2, 482, "9.9-point gap, tied for the eighth-widest in that direction among the 482 players"],
  ["nba_teams/ind", (k) => k.ppg_latest_season, "high", 27, 1, 30, "27th of the 30 teams"],
  ["nba_teams/cle", (k) => k.ppg_latest_season, "high", 4, 1, 30, "ranks fourth of the 30 teams"],
  ["nba_teams/okc", (k) => k.top_contributor_pra_per36, "high", 3, 1, 30, "third-highest top-contributor rate of the 30 teams"],
  ["mlb_batters/yordan_alvarez", (k) => k.exit_velo_p90, "high", 8, 2, 485, "tied for eighth-highest among the 485 batters"],
  ["mlb_batters/ketel_marte", (k) => k.avg_estimated_woba_on_contact, "high", 10, 1, 485, "tenth-highest among the 485 batters"],
  ["mlb_batters/bo_bichette", (k) => k.n_batted_balls! / k.pitches_faced!, "high", 12, 1, 485, "12th-highest ratio of recorded exit-velocity rows to pitches among 485 batters"],
  ["mlb_batters/salvador_perez", (k) => k.n_batted_balls! / k.pitches_faced!, "high", 35, 1, 485, "35th-highest ratio of recorded exit-velocity rows to pitches among 485 batters"],
  ["soccer/leverkusen", (k) => k.gf_l10, "high", 3, 1, 187, "third among the 187 clubs"],
  ["soccer/barcelona", (k) => k.ppg_l10, "high", 1, 1, 187, "highest among the 187 clubs"],
  ["soccer/bayern_munich", (k) => k.gf_l10, "high", 1, 1, 187, "highest rate among the 187 clubs"],
  ["soccer/bayern_munich", (k) => k.gd_l10, "high", 1, 1, 187, "widest margin among the 187 clubs"],
  ["soccer/juventus", (k) => k.ga_l10, "low", 1, 3, 187, "lowest rate among the 187 clubs, shared with Lille and West Brom"],
  ["soccer/paris_sg", (k) => k.clean_sheet_rate_season, "high", 1, 1, 187, "highest season clean-sheet rate among the 187 clubs"],
  ["soccer/roma", (k) => k.clean_sheet_rate_home! - k.clean_sheet_rate_away!, "high", 2, 5, 187, "One of the 187 clubs has a wider one and four match it"],
  ["tennis/juan_martin_del_potro_atp", (k) => k.clay_minus_hard_career, "low", 19, 1, 184, "19th-widest gap in favor of hard courts among the 184 players"],
  ["tennis/marin_cilic_atp", (k) => k.grass_adapt_career, "high", 11, 1, 153, "11th-highest among the 153 players"],
];

it.each(RANKS)("%s ranks over the full table", (path, measure, direction, rank, ties, size, words) => {
  const [pack, slug] = path.split("/");
  const entries = json(join(DATA, "showcase", `atlas_${FILE[pack]}_manifest.json`)).entries as Array<{ card_path: string; key_numbers: KN }>;
  const rows = entries.map((e) => ({ slug: e.card_path.split(/[\\/]/).pop()!.replace(/\.[a-z0-9]+$/i, ""), value: measure(e.key_numbers) }))
    .filter((r): r is { slug: string; value: number } => typeof r.value === "number" && Number.isFinite(r.value))
    .map((r) => ({ ...r, value: round(r.value) }));
  const own = rows.find((r) => r.slug === slug)!.value;
  expect(rows).toHaveLength(size);
  expect(1 + rows.filter((r) => (direction === "high" ? r.value > own : r.value < own)).length).toBe(rank);
  expect(rows.filter((r) => r.value === own)).toHaveLength(ties);
  expect(lines(note(path))).toContain(words);
});

it("states Embiid's games against the median of the whole table", () => {
  const games = (json(join(DATA, "showcase", "atlas_nba_manifest.json")).entries as Array<{ key_numbers: KN }>).map((e) => e.key_numbers.career_games!).sort((a, b) => a - b);
  const median = (games[games.length / 2 - 1] + games[games.length / 2]) / 2;
  expect(note("nba_players/joel_embiid").context_note).toContain(`93 games, below the median of ${median} games for the ${games.length} players`);
});

it("names the comparison group in every note", () => {
  for (const pack of readdirSync(NOTES)) for (const file of readdirSync(join(NOTES, pack))) {
    const n = json(join(NOTES, pack, file)) as Note;
    expect(`${lines(n)} ${n.context_note}`, `${pack}/${file}`).not.toMatch(/in this set|(profiled|covered) here|marquee|insight files|pack of stars|stars here/i);
  }
});
