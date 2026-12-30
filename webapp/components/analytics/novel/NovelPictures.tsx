// NovelPictures.tsx -- the measurements that carry intervals or a time profile, drawn. Every value is
// read from the artifact the card names; worked out here: rankings, counts and the season intervals.
import { count, pct, sportInText, sportName } from "@/components/charts/answerMath";
import { PlotSection, points, RowPlot, signedPoints, wholePct } from "./RowPlot";

type CI = [number, number];
export interface NovelPictureData {
  rest: { as_of?: string; panels: { rest_differential: { n_games: number; cells: Array<{ cell: string; n_games: number; home_win_frequency: number | null; ci95: CI; masked: boolean }> };
    contrast_vs_equal_rest: Array<{ cell: string; excludes_zero: boolean }>;
    season_stability: Array<{ season: string; n_games: number; home_more_minus_away_more: number | null; cells: Array<{ cell: string; n_games: number; home_win_frequency: number | null }> }> } };
  starter: { as_of?: string; panels: { rest_buckets: { n_starts: number; cells: Array<{ cell: string; n_starts: number; win_frequency: number | null; ci95: CI; masked: boolean }> }; contrast_vs_standard: Array<{ cell: string; n_starts: number; delta_vs_standard: number; ci95: CI; excludes_zero: boolean }>; season_stability: Array<{ season: string }> } };
  line: { window_caption: string; results: Array<{ sport: string; n_move_pairs: number; observation_window: { start: string; end: string; days: number }; cumulative_fraction_by_boundary_h: Record<string, number> }> };
  foresight: { as_of?: string; results: Record<string, { checkpoints: Array<{ checkpoint: string; n: number; market_skill: number; model_skill: number }> }> };
  /** Games per sport in the same recorded set, from calibration_stability.json. */
  games: Record<string, { n_games: number }>;
}

const file = (name: string) => `public/data/showcase/${name}.json`;
const DAYS: Record<string, string> = {
  "away +2 or more": "Visitors 2 or more days fresher", "away +1": "Visitors 1 day fresher", equal: "Equal rest",
  "home +1": "Home team 1 day fresher", "home +2 or more": "Home team 2 or more days fresher",
};
const half = <span>Marks: the measured share. Lines: 95% intervals from the file.</span>;

const league = (id: string) => sportName(id).replace("wnba", "WNBA");
export const seasonSpan = (items: Array<{ season: string }>) => `${items[0].season} to ${items[items.length - 1].season}`;

type Season = NovelPictureData["rest"]["panels"]["season_stability"][number];
/** Standard error of a season's difference between two separate groups of games; null when a group is masked. */
export function seasonError(item: Season): number | null {
  const parts = ["home rested more", "away rested more"].map((name) => item.cells.find((cell) => cell.cell === name));
  if (parts.some((cell) => cell?.home_win_frequency == null)) return null;
  return Math.sqrt(parts.reduce((sum, cell) => sum + cell!.home_win_frequency! * (1 - cell!.home_win_frequency!) / cell!.n_games, 0));
}

export function NovelPictures({ data }: { data: NovelPictureData }) {
  const rest = data.rest.panels.rest_differential;
  const restCells = rest.cells.filter((cell) => !cell.masked && cell.home_win_frequency !== null);
  const clear = data.rest.panels.contrast_vs_equal_rest.filter((item) => item.excludes_zero);
  const seasons = data.rest.panels.season_stability.filter((item) => item.home_more_minus_away_more !== null);
  const starter = data.starter.panels.rest_buckets;
  const starterClear = data.starter.panels.contrast_vs_standard.filter((item) => item.excludes_zero).length;
  const seasonMin = Math.min(...seasons.map((s) => s.home_more_minus_away_more!)), seasonMax = Math.max(...seasons.map((s) => s.home_more_minus_away_more!));
  // The group with the widest interval is described on its own: it is the one that stays undecided.
  const wide = data.starter.panels.contrast_vs_standard.reduce((a, b) => b.ci95[1] - b.ci95[0] > a.ci95[1] - a.ci95[0] ? b : a);
  const narrow = data.starter.panels.contrast_vs_standard.filter((item) => item !== wide);
  const bound = Math.max(...narrow.flatMap((item) => item.ci95.map(Math.abs)));
  // The NBA row rests on few price series, so it is drawn last and never leads the title.
  const line = [...data.line.results].sort((a, b) => Number(a.sport === "nba") - Number(b.sport === "nba"));
  const left = line.filter((item) => item.sport !== "nba").map((item) => ({ sport: item.sport, share: 1 - item.cumulative_fraction_by_boundary_h["1.0"] })).sort((a, b) => b.share - a.share);
  const nbaSeries = data.line.window_caption.match(/([\d,]+) for the NBA/)?.[1];
  return <>
    <PlotSection id="rest" title="Does rest go with winning?" lead="Two measurements ask this: days between games for NBA teams, and days between starts for MLB pitchers. NBA home teams won more often the fresher they were, but only the largest advantage stands clear of equal rest. The seasons differ by no more than chance alone could produce. For pitchers no group differs clearly from four days.">
      <RowPlot id="nv-rest" title={`NBA home teams won ${pct(restCells[restCells.length - 1].home_win_frequency!)} with the largest rest advantage and ${pct(restCells[0].home_win_frequency!)} with the largest disadvantage`}
        axis="Share of games won by the home team" ticks={[0.4, 0.5, 0.6, 0.7]} tickText={wholePct} source={file("novel_rest_asymmetry")}
        rows={restCells.map((cell) => ({ id: cell.cell, label: DAYS[cell.cell] ?? cell.cell, sub: `${count(cell.n_games)} games`, points: [{ value: cell.home_win_frequency!, lo: cell.ci95[0], hi: cell.ci95[1] }],
          text: <><strong>{pct(cell.home_win_frequency!)}</strong> ({pct(cell.ci95[0])} to {pct(cell.ci95[1])})</> }))}
        caption={<>{count(rest.n_games)} NBA games, seasons {seasonSpan(data.rest.panels.season_stability)}. {half} The axis starts at 40%. Only {clear.length} of the {data.rest.panels.contrast_vs_equal_rest.length} groups differs clearly from equal rest. Teams, travel and schedules differ between groups, so this is not the effect of rest.</>} />
      <RowPlot id="nv-rest-season" title={`By season, the difference ran from ${points(seasonMin)} to ${points(seasonMax)}`}
        axis="Home win share when fresher minus when less fresh, percentage points" ticks={[-0.1, 0, 0.1, 0.2, 0.3]} tickText={signedPoints} zero={0} source={file("novel_rest_asymmetry")}
        rows={seasons.map((item) => { const value = item.home_more_minus_away_more!, error = seasonError(item), lo = value - 1.96 * (error ?? 0), hi = value + 1.96 * (error ?? 0);
          return { id: item.season, label: item.season, sub: `${count(item.n_games)} games`, points: [error === null ? { value } : { value, lo, hi }], text: <><strong>{points(value)}</strong>{error === null ? "" : ` (${points(lo)} to ${points(hi)})`}</> }; })}
        caption="The same NBA games, split by season. Each mark compares games in which the home team had more rest with games in which the visitors had more. Lines: 95% intervals worked out on this page from the shares and counts in the file. They overlap widely: chance alone could produce a spread of this size, so this does not show that the slope changes from season to season." />
      <RowPlot id="nv-starter" title={`Rest days of the MLB starting pitcher: ${starterClear} of ${data.starter.panels.contrast_vs_standard.length} groups differ clearly from four days`}
        axis="Share of games won by the pitcher's team" ticks={[0.4, 0.45, 0.5, 0.55, 0.6]} tickText={wholePct} source={file("novel_starter_rest_absorption")}
        rows={starter.cells.filter((cell) => !cell.masked && cell.win_frequency !== null).map((cell) => ({ id: cell.cell, label: `${cell.cell} days of rest`, sub: `${count(cell.n_starts)} starts`, points: [{ value: cell.win_frequency!, lo: cell.ci95[0], hi: cell.ci95[1] }],
          text: <><strong>{pct(cell.win_frequency!)}</strong> ({pct(cell.ci95[0])} to {pct(cell.ci95[1])})</> }))}
        caption={<>{count(starter.n_starts)} team starts, seasons {seasonSpan(data.starter.panels.season_stability)}. {half} The axis starts at 40%. This is a null result. For {narrow.map((item) => `${item.cell} days`).join(" and ")}, the intervals rule out a difference from four days of more than {(bound * 100).toFixed(1)} points. The group with {wide.cell} days is undecided: {points(wide.delta_vs_standard)} ({points(wide.ci95[0])} to {points(wide.ci95[1])}) on {count(wide.n_starts)} starts.</>} />
    </PlotSection>
    <PlotSection id="prices" title="When do prices move before a game?">
      <RowPlot id="nv-line" title={`One hour before the start, ${pct(left[0].share)} of price movement was still to come in ${sportInText(left[0].sport)} and ${pct(left[left.length - 1].share)} in ${sportInText(left[left.length - 1].sport).toLowerCase().replace("wnba", "the WNBA")}`}
        axis="Share of all recorded movement already done" ticks={[0, 0.25, 0.5, 0.75, 1]} tickText={wholePct} source={file("novel_line_half_life")}
        legend={[{ mark: "ring", text: "6 hours before" }, { mark: "square", text: "3 hours before" }, { mark: "fill", text: "1 hour before" }]}
        rows={line.map((item) => { const f = item.cumulative_fraction_by_boundary_h; return { id: item.sport, label: league(item.sport), sub: `${item.observation_window.days} days from ${item.observation_window.start}, ${count(item.n_move_pairs)} price steps`,
          points: [{ value: f["6.0"], mark: "ring" as const }, { value: f["3.0"], mark: "square" as const }, { value: f["1.0"] }], text: <>{pct(f["6.0"])}, then {pct(f["3.0"])}, then {pct(f["1.0"])}</> }; })}
        caption={`The sports were recorded for different windows of ${Math.min(...line.map((item) => item.observation_window.days))} to ${Math.max(...line.map((item) => item.observation_window.days))} days, given in each row, all ending by ${line.map((item) => item.observation_window.end).sort().pop()}. None is a season. Moves in both directions are added up, so this is activity, not how far a price ended from where it began. Price steps come from far fewer games. The NBA row comes last and is left out of the title: its window starts after the regular season and it rests on ${nbaSeries ? `only ${nbaSeries}` : "few"} price series.`} />
    </PlotSection>
    <PlotSection id="market" title="How far is my model behind the market during a game?" lead="Both are scored against a simple forecast that knows only the scoreboard. Above zero is closer to the results than that simple forecast; below zero is worse.">
      {Object.entries(data.foresight.results).map(([sport, { checkpoints }]) => {
        const behind = checkpoints.filter((item) => item.market_skill > item.model_skill).length;
        const worse = checkpoints.filter((item) => item.model_skill < 0).length;
        const marketWorse = checkpoints.filter((item) => item.market_skill < 0);
        const unit = sport === "mlb" ? "Inning" : "Minute";
        const low = Math.min(...checkpoints.flatMap((item) => [item.model_skill, item.market_skill]));
        const ticks = low < -0.5 ? [-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8] : [-0.2, 0, 0.2, 0.4, 0.6];
        return <RowPlot key={sport} id={`nv-market-${sport}`} title={`${sportName(sport)}: the market price was closer than my model at ${behind} of ${checkpoints.length} points in the game`}
          axis="Improvement on the scoreboard-only forecast (Brier score, share)" ticks={ticks} tickText={wholePct} zero={0} open={10} source={file("novel_market_foresight_premium")}
          legend={[{ mark: "ring", text: "Market price" }, { mark: "fill", text: "My model" }]}
          rows={checkpoints.map((item) => ({ id: item.checkpoint, label: `${unit} ${item.checkpoint}`, sub: `${count(item.n)} forecasts`, points: [{ value: item.market_skill, mark: "ring" as const }, { value: item.model_skill }],
            text: <>market {pct(item.market_skill)}, model {pct(item.model_skill)}</> }))}
          caption={`${count(data.games[sport]?.n_games)} games, ${checkpoints.length} points in the game. My model was worse than the scoreboard-only forecast at ${worse} of them. The market price was worse than it at ${marketWorse.length}${marketWorse.length ? ` (${unit.toLowerCase()}${marketWorse.length > 1 ? "s" : ""} ${marketWorse.map((item) => item.checkpoint).join(", ")})` : ""}. Many forecasts come from the same game, so the counts overstate the evidence, and the file has no interval. One simple model is compared here, not every model on this site.`} />;
      })}
    </PlotSection>
  </>;
}
