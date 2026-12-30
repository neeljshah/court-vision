// CountGrid.tsx -- balls by strikes, shaded by the share of pitches in the strike zone
// (mlb_count_leverage.json, by_exact_count). The table itself holds every figure, so nothing is folded.
import { count, pct } from "@/components/charts/answerMath";
import type { ExactCountData } from "@/lib/analytics/exactCountContext";
import { HeatGrid } from "../blowout-timing/HeatGrid";
import { PlotSection } from "../novel/RowPlot";

const SOURCE = "public/data/showcase/mlb_count_leverage.json";
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function CountGrid({ exact }: { exact: ExactCountData }) {
  const cells = exact.rows.flatMap((row) => row.inZoneRate !== null && row.n !== null ? [{ balls: row.balls, strikes: row.strikes, n: row.n, zone: row.inZoneRate }] : []);
  if (!cells.length) return null;
  const sorted = [...cells].sort((a, b) => a.zone - b.zone), low = sorted[0], high = sorted[sorted.length - 1];
  const balls = [...new Set(cells.map((cell) => cell.balls))].sort((a, b) => a - b);
  const strikes = [...new Set(cells.map((cell) => cell.strikes))].sort((a, b) => a - b);
  // The shading runs between the two whole tens around the data, and the key prints both ends.
  const scale: [number, number] = [Math.floor(low.zone * 10) / 10, Math.ceil(high.zone * 10) / 10];
  const name = (cell: { balls: number; strikes: number }) => `${many(cell.balls, "ball")} and ${many(cell.strikes, "strike")}`;
  return <PlotSection id="count-grid" title="The count as a grid" lead="One step right is one more strike. One step down is one more ball.">
    <HeatGrid id="cc-grid" title={`The share of pitches in the strike zone runs from ${pct(low.zone)} at ${name(low)} to ${pct(high.zone)} at ${name(high)}`}
      rowHead="Balls" colHead="Strikes" cols={strikes.map((n) => many(n, "strike"))} empty="not published" scale={scale} unit="Share of pitches in the strike zone" source={SOURCE}
      rows={balls.map((b) => ({ id: String(b), label: many(b, "ball"), cells: strikes.map((s) => {
        const cell = cells.find((item) => item.balls === b && item.strikes === s);
        return cell ? { value: cell.zone, small: count(cell.n) } : null;
      }) }))}
      caption={`${count(cells.reduce((sum, cell) => sum + cell.n, 0))} pitches, 2025 MLB season; the small figure is the number of pitches at that count. The share uses the pitches with a recorded location. Which batters and pitchers reach a count differs by count, so this is not the effect of the count itself. No interval is published.`} />
  </PlotSection>;
}
