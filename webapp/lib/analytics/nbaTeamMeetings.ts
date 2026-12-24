type Fields = Record<string, unknown>;

function fields(value: unknown): value is Fields {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function cutoff(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value) ? value : null;
}

function ordered(rows: unknown[], a: string, b: string) {
  const matches = rows.filter((row): row is Fields => fields(row) && row.row === a && row.col === b);
  return matches.length === 1 ? matches[0] : null;
}

/** Mirror rows describe the same games. Use them to check each value, never to increase the sample. */
export function nbaTeamMeetings(grid: unknown, a?: string, b?: string) {
  if (!a || !b || a === b || !fields(grid) || !Array.isArray(grid.pairings) || !fields(grid.mask)) return null;
  const minimum = grid.mask.min_meetings;
  if (typeof minimum !== "number" || !Number.isSafeInteger(minimum) || minimum < 2) return null;
  const forward = ordered(grid.pairings, a, b);
  const reverse = ordered(grid.pairings, b, a);
  if (!forward || !reverse) return null;
  const { n_meetings: games, mean_total: total, mean_margin: margin } = forward;
  if (typeof games !== "number" || !Number.isSafeInteger(games) || games < minimum || games !== reverse.n_meetings) return null;
  const coverage = fields(grid.input_coverage) ? grid.input_coverage : {};
  const seasons = coverage.seasons;
  const combined = typeof total === "number" && Number.isFinite(total) && total >= 0 && total === reverse.mean_total ? total : null;
  return {
    a, b, games, minimum,
    total: combined,
    margin: typeof margin === "number" && Number.isFinite(margin) && reverse.mean_margin === -margin &&
      (combined === null || Math.abs(margin) <= combined) ? margin : null,
    cutoff: cutoff(coverage.date_max),
    seasons: Array.isArray(seasons) && seasons.length && seasons.every(s => typeof s === "string" && /^\d{4}-\d{2}$/.test(s))
      ? seasons.join(", ") : null,
  };
}

/** A missing opponent could change either extreme. Only rank complete, reciprocal team rows. */
export function nbaScoringExtremes(grid: unknown, team: string, teams: string[]) {
  if (!teams.includes(team) || teams.length < 3 || new Set(teams).size !== teams.length) return null;
  const opponents = [];
  for (const other of teams) {
    if (other === team) continue;
    const pair = nbaTeamMeetings(grid, team, other);
    if (!pair || pair.total === null) return null;
    opponents.push({ ...pair, total: pair.total });
  }
  opponents.sort((a, b) => a.total - b.total || a.b.localeCompare(b.b));
  const { total: low, seasons, cutoff: date, minimum } = opponents[0];
  const high = opponents[opponents.length - 1].total;
  const groups = high === low ? [{ label: "All opponents", total: high, pairs: opponents }] : [
    { label: "Highest average", total: high, pairs: opponents.filter(row => row.total === high) },
    { label: "Lowest average", total: low, pairs: opponents.filter(row => row.total === low) },
  ];
  return { seasons, cutoff: date, minimum, groups, count: opponents.length };
}
