// ExpectedError -- MLB only: the average error found in each cell beside the average error that a forecast
// which was exactly right would also make, 2p(1-p). Arithmetic on published figures, not a model run.
// Sources: public/data/showcase/residual_anatomy.json (mean_abs_residual) and
// state_conditioned_calibration.json (mean_p, mean_y of the same cells, model side).
import { Depth, Fold, PlainTable } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { bandName, count, pct, phaseLabel } from "@/components/charts/answerMath";
import { snapshot } from "@/lib/analytics/labHelpers";

type Segment = { time_bucket: string; prob_bucket: string; n: number; mean_abs_residual: number };
type Bucket = { time_bucket: string; prob_bucket: string; source: string; n: number; mean_p: number; mean_y: number };
export type ExpectedRow = { phase: string; band: string; n: number; meanP: number; meanY: number; found: number; expected: number; spread: number };

const PHASES = ["early", "mid", "late"];

/** One row a cell, in the order of the game. `spread` is the most by which `expected` can be too high because
 *  it uses the average forecast of the cell: twice the largest variance that forecasts inside the band allow. */
export function expectedRows(): ExpectedRow[] {
  const buckets = snapshot<{ sports: { mlb: { buckets: Bucket[] } } }>("state_conditioned_calibration").sports.mlb.buckets.filter((row) => row.source === "model");
  return snapshot<{ sports: { mlb: { segments: Segment[] } } }>("residual_anatomy").sports.mlb.segments.flatMap((segment) => {
    const cell = buckets.find((row) => row.time_bucket === segment.time_bucket && row.prob_bucket === segment.prob_bucket);
    if (!cell) return [];
    const [low, high] = segment.prob_bucket.split("-").map(Number);
    const p = cell.mean_p;
    return [{ phase: segment.time_bucket, band: segment.prob_bucket, n: segment.n, meanP: p, meanY: cell.mean_y, found: segment.mean_abs_residual, expected: 2 * p * (1 - p), spread: 2 * (p - low) * (high - p) }];
  }).sort((a, b) => PHASES.findIndex((name) => a.phase.startsWith(name)) - PHASES.findIndex((name) => b.phase.startsWith(name)) || a.meanP - b.meanP);
}

/** The results lie further from 50% than the average forecast does, on the forecast's own side. */
export const moreOneSided = (row: ExpectedRow) => (row.meanP > 0.5 ? row.meanY > row.meanP : row.meanY < row.meanP);

export function ExpectedError() {
  const rows = expectedRows();
  if (!rows.length) return null;
  const games = snapshot<{ sports: { mlb: { n_files: number } } }>("residual_anatomy").sports.mlb.n_files;
  const lower = rows.filter((row) => row.found < row.expected);
  const clear = lower.filter((row) => row.expected - row.found > row.spread);
  const oneSided = rows.filter(moreOneSided).length;
  const most = Math.max(...rows.map((row) => row.spread));
  const chart = rows.map((row): ChartRow => ({
    key: `${row.phase}-${row.band}`, group: phaseLabel(row.phase), label: `Forecast ${bandName(row.band)}`, sub: `${count(row.n)} forecasts`,
    points: [{ name: "Found", value: row.found, tone: "model" }, { name: "If exactly right", value: row.expected, tone: "third" }],
  }));
  return (
    <Depth id="expected-error-h" title="A right forecast misses too">
      <p>A forecast of 70% that is exactly right still misses: by 0.3 when the outcome happens and by 0.7 when it does not. Its average miss is 2p(1-p), where p is the forecast. The hollow mark is that figure for each MLB cell; the filled mark is the average miss found.</p>
      <RowChart id="expected-error" rows={chart} format={(value) => value.toFixed(3)} axisLabel="Average distance from the result (0 to 1)"
        title={`MLB: the average miss is smaller than an exactly right forecast would make in ${lower.length} of ${rows.length} cells, and in ${clear.length} of them by more than averaging can explain`}
        caption={<>{count(rows.reduce((sum, row) => sum + row.n, 0))} forecasts from {count(games)} MLB games. A smaller miss is not a sign of a better forecast. In {oneSided} of the {rows.length} cells the results were more one-sided than the forecast said, so the forecast was too cautious there.{oneSided < rows.length ? ` The other ${rows.length - oneSided} do not show that: their results were no further from 50% than the forecast, on its own side.` : null} The expected value uses each cell&apos;s average forecast, which overstates it a little, by at most {most.toFixed(3)}; in {clear.length} of the {lower.length} cells the difference is larger than that can explain. Forecasts repeat within a game and no interval is published. Soccer is left out: a draw has no place in this formula. This is arithmetic on published figures, not a new model run.</>} />
      <Fold summary="The averages behind this chart, as a table">
        <PlainTable title="MLB: average forecast, average result and average miss" head={["Cell", "Forecasts", "Average forecast", "Outcome happened", "Miss found", "Miss if exactly right"]}
          rows={rows.map((row) => [`${phaseLabel(row.phase)}, forecast ${bandName(row.band)}`, count(row.n), pct(row.meanP), pct(row.meanY), row.found.toFixed(3), row.expected.toFixed(3)])} />
      </Fold>
    </Depth>
  );
}
