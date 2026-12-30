// ForecastShift.tsx -- the largest MLB changes between two game states: how far the results moved, and how far
// the model's average forecast moved. Joins why_attribution.json to state_conditioned_calibration.json.
import { bandName, count, phaseName } from "@/components/charts/answerMath";
import type { StateContrast, StatePopulation } from "@/lib/analytics/stateContrasts";
import { PlotSection, points, RowPlot, signedPoints } from "../novel/RowPlot";

export interface ForecastBucket { time_bucket: string; prob_bucket: string; source: string; mean_p: number }
export interface Shift { contrast: StateContrast; results: number; forecast: number }

/** Every comparison with a published average forecast on both sides, largest change in results first. */
export function forecastShifts(contrasts: StateContrast[], buckets: ForecastBucket[]): Shift[] {
  const mean = (state: StatePopulation) => buckets.find((row) => row.source === "model" && row.time_bucket === state.time && row.prob_bucket === state.probabilityBand)?.mean_p;
  return contrasts.flatMap((contrast) => {
    const from = mean(contrast.from), to = mean(contrast.to);
    return from === undefined || to === undefined ? [] : [{ contrast, results: contrast.winprobDelta, forecast: to - from }];
  }).sort((a, b) => Math.abs(b.results) - Math.abs(a.results));
}

const less = (rows: Shift[]) => rows.filter((row) => Math.abs(row.forecast) < Math.abs(row.results)).length;

export function ForecastShift({ contrasts, buckets, soccerGames }: { contrasts: StateContrast[]; buckets: ForecastBucket[]; soccerGames?: number }) {
  const all = forecastShifts(contrasts, buckets), rows = all.slice(0, 10);
  if (!rows.length) return null;
  const floor = Math.min(...rows.map((row) => row.contrast.minSupportN));
  return <PlotSection id="forecast-shift" title="Did the forecast move as far as the results?" lead="Each row compares two groups of MLB moments: one phase and forecast range, then another in the next phase. One mark is the change in how often the home team won. The other is the change in the model's average forecast.">
    <RowPlot id="sc-forecast-shift" title={`In ${less(rows)} of the ${rows.length} largest changes, the average forecast moved less than the results did`}
      axis="Second group minus first group, percentage points" ticks={[-1, -0.5, 0, 0.5, 1]} tickText={signedPoints} zero={0} source="public/data/showcase/why_attribution.json"
      legend={[{ mark: "fill", text: "Change in the share of home wins" }, { mark: "ring", text: "Change in the model's average forecast" }]}
      rows={rows.map(({ contrast: { from, to }, results, forecast }) => ({ id: `${from.time}|${from.probabilityBand}|${to.time}|${to.probabilityBand}`,
        label: `Forecast ${bandName(from.probabilityBand)}, then ${bandName(to.probabilityBand)}`, sub: `${phaseName(from.time)}, then ${phaseName(to.time)}; ${count(from.n)} and ${count(to.n)} moments`,
        points: [{ value: results }, { value: forecast, mark: "ring" as const }], text: <>results <strong>{points(results)}</strong>, forecast {points(forecast)}</> }))}
      caption={`Two groups of moments are compared, not the same games followed over time. The file has no interval. Every row has at least ${count(floor)} moments on its smaller side. The rows were picked because their results differed most, which favours rows where the results moved further. Over all ${all.length} comparisons the forecast moved less in ${less(all)}.${soccerGames ? ` International soccer is left out: ${count(soccerGames)} games are too few.` : ""} The average forecasts come from state_conditioned_calibration.json.`} />
  </PlotSection>;
}
