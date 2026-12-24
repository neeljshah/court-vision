import type { ResearchRow } from "./researchTypes";

type Entry = Record<string, unknown>;

function measurement(count: unknown, share: unknown, games: number) {
  const validCount = typeof count === "number" && Number.isSafeInteger(count) && count >= 0 && count <= games;
  const validShare = typeof share === "number" && Number.isFinite(share) && share >= 0 && share <= 1;
  // The producer rounds shares to three decimals. Keep that rounding, including half steps.
  if (validCount && validShare && Math.abs(count / games - share) > 0.0005 + Number.EPSILON) {
    return { count: null, share: null };
  }
  return { count: validCount ? count : null, share: validShare ? share : null };
}

/** Share the same recorded game denominators between team cards and the schedule explorer. */
export function buildNbaScheduleRows(source: Entry[]): ResearchRow[] {
  const keys = source.map(r => `${r?.team}/${r?.season}`);
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return source.flatMap((r, index): ResearchRow[] => {
    if (!r || typeof r.team !== "string" || !/^[A-Z]{3}$/.test(r.team) ||
        typeof r.season !== "string" || !/^\d{4}-\d{2}$/.test(r.season) ||
        counts.get(keys[index]) !== 1 || typeof r.games !== "number" ||
        !Number.isSafeInteger(r.games) || r.games < 20) return [];
    const back = measurement(r.b2b_games, r.b2b_freq, r.games);
    const three = measurement(r.games_3in4, r.freq_3in4, r.games);
    const four = measurement(r.games_4in6, r.freq_4in6, r.games);
    return [{
      id: `schedule-${index}`, label: r.team, group: r.season,
      values: {
        compression: back.share === null || three.share === null || four.share === null
          ? null : (back.share + three.share + four.share) / 3,
        b2b: back.share, three_in_four: three.share, four_in_six: four.share, games: r.games,
        b2b_games: back.count, games_3in4: three.count, games_4in6: four.count,
      },
      sourcePaths: ["team", "season", "games", "b2b_games", "b2b_freq", "games_3in4", "freq_3in4", "games_4in6", "freq_4in6"]
        .map(field => `per_team_season_frequencies[${index}].${field}`),
    }];
  });
}
