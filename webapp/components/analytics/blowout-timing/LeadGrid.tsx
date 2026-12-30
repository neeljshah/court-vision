// LeadGrid.tsx -- NBA: how often the home team won, by its lead and the minutes left (comeback_atlas.json).
// The file's own forecast is not drawn: the comparison here is the market's price against the result.
import { count, pct } from "@/components/charts/answerMath";
import { PlotSection } from "../novel/RowPlot";
import { HeatGrid, HeatTable, type HeatRow } from "./HeatGrid";
import styles from "./HeatGrid.module.css";

const SOURCE = "public/data/showcase/comeback_atlas.json";
/** Left to right as a game runs. The last two minutes and overtime are left out, see the caption. */
export const TIME_BANDS = ["rem_36_99", "rem_24_36", "rem_12_24", "rem_05_12", "rem_02_05"] as const;

export interface LeadCell { lead_band: string; time_band: string; n_games: number; n_ticks: number; outcome_rate: number; market_mean_prob: number; masked_n_lt_30: boolean }
export interface LeadSource { as_of?: string; cells: LeadCell[] }

/** "rem_05_12" -> "5 to 12"; the file writes 99 for an open end. */
const span = (low: string, high: string) => high === "99" ? `${Number(low)} or more` : `${Number(low)} to ${Number(high)}`;
const minutes = (band: string) => { const [, low, high] = band.split("_"); return span(low, high); };
/** "lead_+05_10" -> its sort key and its name. */
function lead(band: string): { order: number; label: string } {
  const match = /^lead_([+-])(\d+)_(\d+)$/.exec(band);
  if (!match) return { order: 0, label: "Level" };
  return { order: Number(`${match[1]}${match[2]}`), label: `${match[1] === "+" ? "Ahead" : "Behind"} by ${span(match[2], match[3])}` };
}

/** The cells of the five drawn time bands, and the part of the file that the grid leaves out. */
export function leadGrid({ cells }: LeadSource) {
  const drawn = cells.filter((cell) => TIME_BANDS.some((band) => band === cell.time_band));
  const shown = drawn.filter((cell) => !cell.masked_n_lt_30);
  const leads = [...new Set(drawn.map((cell) => cell.lead_band))].sort((a, b) => lead(b).order - lead(a).order);
  const at = (leadBand: string, timeBand: string) => shown.find((cell) => cell.lead_band === leadBand && cell.time_band === timeBand);
  const rows = (cellOf: (cell: LeadCell) => { value: number; small: string }): HeatRow[] => leads.map((band) => ({
    id: band, label: lead(band).label,
    cells: TIME_BANDS.map((time) => { const cell = at(band, time); return cell ? cellOf(cell) : null; }),
  }));
  const moments = (list: LeadCell[]) => list.reduce((sum, cell) => sum + cell.n_ticks, 0);
  const all = moments(cells);
  // The caption counts only the moments behind a printed share; thin cells still belong to the drawn columns.
  return { drawn, shown, at, rows, moments: moments(shown), leftOutShare: all ? 1 - moments(drawn) / all : 0 };
}

export function LeadGrid({ source }: { source: LeadSource }) {
  const grid = leadGrid(source);
  if (!grid.shown.length) return null;
  const early = grid.at("lead_+05_10", "rem_24_36"), late = grid.at("lead_+05_10", "rem_05_12");
  const games = grid.shown.map((cell) => cell.n_games);
  const gaps = grid.shown.map((cell) => Math.abs(cell.outcome_rate - cell.market_mean_prob));
  const axes = { rowHead: "Home team, points", colHead: "Minutes left in regulation", cols: TIME_BANDS.map(minutes), empty: "too few games" };
  return <PlotSection id="nba-leads" title="How often did a lead hold in the NBA?" lead="Find the home team's lead on the left and the minutes left along the top. The cell gives how often the home team went on to win. In the rows below Level the visiting team leads, so there the figure is how often the home team came back.">
    <HeatGrid id="bt-lead-grid" {...axes} rows={grid.rows((cell) => ({ value: cell.outcome_rate, small: count(cell.n_games) }))} scale={[0, 1]} unit="Share of recorded moments after which the home team won" source={SOURCE}
      title={early && late ? `A home lead of 5 to 10 points ended in a win ${pct(early.outcome_rate)} of the time with ${minutes("rem_24_36")} minutes left, and ${pct(late.outcome_rate)} with ${minutes("rem_05_12")} left` : "How often the home team won, by its lead and the time left"}
      caption={<>The small figure is the number of games, from {count(Math.min(...games))} to {count(Math.max(...games))} in a cell. Shares are averages over {count(grid.moments)} recorded moments, not games, and one game sits in many cells. A cell with fewer than 30 games, or none, prints no share. The bands are as the file names them; it does not say which one a lead of exactly 10 belongs to. No interval is published.{source.as_of ? ` File dated ${source.as_of}.` : ""}</>}>
      <p className={styles.note}>The last two minutes and overtime are left out. About half of the source rows were recorded after the final buzzer, when the result was already known, and they fall in those two columns. Together the two hold {pct(grid.leftOutShare, 0)} of the recorded moments in the file.</p>
      <details className={styles.fold}><summary>Show the market&apos;s average price for each cell</summary>
        <p className={styles.note}>The price is the average in-play market price for a home win at the same moments. It was within 3 points of the result in {gaps.filter((gap) => gap <= 0.03).length} of {gaps.length} cells; the largest difference is {(Math.max(...gaps) * 100).toFixed(1)} points. The small figure is the number of recorded moments.</p>
        <HeatTable label="Average market price for a home win, by home lead and minutes left" {...axes} rows={grid.rows((cell) => ({ value: cell.market_mean_prob, small: count(cell.n_ticks) }))} />
      </details>
    </HeatGrid>
  </PlotSection>;
}
