// mlbTeams.ts -- MLB club names for rows that come from a Kalshi listing. Kalshi titles
// carry the city plus at most a letter ("Los Angeles D", "New York Y", "A's"); the page
// prints the full club name. The ticker (KXMLBGAME-<date><time><AWAY><HOME>) uses the codes
// below, which also shows when a stored row has its home and away teams the wrong way round.

const CLUBS: ReadonlyArray<readonly [code: string, short: string, full: string]> = [
  ["ATH", "A's", "Athletics"], ["ATL", "Atlanta", "Atlanta Braves"], ["AZ", "Arizona", "Arizona Diamondbacks"],
  ["BAL", "Baltimore", "Baltimore Orioles"], ["BOS", "Boston", "Boston Red Sox"], ["CHC", "Chicago C", "Chicago Cubs"],
  ["CIN", "Cincinnati", "Cincinnati Reds"], ["CLE", "Cleveland", "Cleveland Guardians"], ["COL", "Colorado", "Colorado Rockies"],
  ["CWS", "Chicago WS", "Chicago White Sox"], ["DET", "Detroit", "Detroit Tigers"], ["HOU", "Houston", "Houston Astros"],
  ["KC", "Kansas City", "Kansas City Royals"], ["LAA", "Los Angeles A", "Los Angeles Angels"], ["LAD", "Los Angeles D", "Los Angeles Dodgers"],
  ["MIA", "Miami", "Miami Marlins"], ["MIL", "Milwaukee", "Milwaukee Brewers"], ["MIN", "Minnesota", "Minnesota Twins"],
  ["NYM", "New York M", "New York Mets"], ["NYY", "New York Y", "New York Yankees"], ["PHI", "Philadelphia", "Philadelphia Phillies"],
  ["PIT", "Pittsburgh", "Pittsburgh Pirates"], ["SD", "San Diego", "San Diego Padres"], ["SEA", "Seattle", "Seattle Mariners"],
  ["SF", "San Francisco", "San Francisco Giants"], ["STL", "St. Louis", "St. Louis Cardinals"], ["TB", "Tampa Bay", "Tampa Bay Rays"],
  ["TEX", "Texas", "Texas Rangers"], ["TOR", "Toronto", "Toronto Blue Jays"], ["WSH", "Washington", "Washington Nationals"],
];

const club = (name: string) => CLUBS.find(([, short, full]) => name === short || name === full);

/** The full club name for an MLB listing name; every other name or sport passes through. */
export function clubName(sport: string, name: string): string {
  return sport === "mlb" ? club(name)?.[2] ?? name : name;
}

export function clubNames<T extends { home: string; away: string }>(sport: string, row: T): T {
  return { ...row, home: clubName(sport, row.home), away: clubName(sport, row.away) };
}

/** "18 Jul 2026" from a Kalshi game ticker (KXMLBGAME-26JUL18...); null for any other id. */
export function tickerDay(gameId: string): string | null {
  const m = /^KX[A-Z]+GAME-(\d{2})([A-Z])([A-Z]{2})(\d{2})/.exec(gameId);
  return m ? `${Number(m[4])} ${m[2]}${m[3].toLowerCase()} 20${m[1]}` : null;
}

/** True when the ticker's away-then-home codes say the row's two teams are swapped. */
export function mlbRowReversed(row: { game_id: string; home: string; away: string }): boolean {
  const teams = /^KXMLBGAME-\d{2}[A-Z]{3}\d{2,6}([A-Z]+)$/.exec(row.game_id)?.[1];
  const home = club(row.home)?.[0];
  const away = club(row.away)?.[0];
  return Boolean(teams && home && away && teams === home + away);
}
