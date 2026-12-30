// IntervalWidths -- what dependence does to an interval. For each MLB reliability bin: the width of a
// 95% Wilson interval if every tick were an independent game, beside the published interval, which
// resamples whole games. Source: public/data/showcase/calibration_stability.json. MLB only: a drawn
// soccer match is graded 0.5, so the counting formula does not apply there.
import { Depth } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { count, pct, wilson95 } from "@/components/charts/answerMath";
import { loadCalibrationReliability } from "@/lib/analytics/calibrationReliability";
import { median } from "@/lib/analytics/observationDependence";

export function IntervalWidths() {
  const series = loadCalibrationReliability().find((item) => item.sport === "mlb" && item.side === "model");
  const rows = (series?.bins ?? []).flatMap((bin, index): ChartRow[] => {
    const [low, high] = bin.meanYCi;
    const naive = bin.n && bin.meanY !== null ? wilson95(bin.meanY * bin.n, bin.n) : null;
    if (!naive || low === null || high === null || bin.lowN) return [];
    return [{ key: String(index), label: `Forecasts ${pct(bin.binLo ?? 0, 0)} to ${pct(bin.binHi ?? 0, 0)}`, sub: `${count(bin.n)} ticks from ${count(bin.nGames)} games`, points: [
      { name: "Counting ticks", value: naive[1] - naive[0], tone: "third" }, { name: "Counting games", value: high - low, tone: "model" }] }];
  });
  const ratio = median(rows.map((row) => row.points[1].value / row.points[0].value));
  if (!series || ratio === null) return null;
  return (
    <Depth id="widths-h" title="What it does to an interval">
      <p>An interval that treats every tick as a new game is far too narrow. This chart takes one published chart, the MLB reliability bins of our model, and shows the width of each bin&apos;s 95% interval both ways.</p>
      <RowChart id="interval-widths" rows={rows} format={(value) => pct(value)} axisLabel="Width of the 95% interval (0.1 is 10 percentage points)"
        title={`Counting games makes the typical interval ${ratio.toFixed(1)} times as wide`}
        caption={`${count(series.meta.nRows)} ticks from ${count(series.meta.nGames)} MLB games. "Counting games" is the published interval, from ${count(series.meta.nBoot)} resamples of whole games. "Counting ticks" is computed here with the Wilson formula, only to show the mistake. ${rows.length} bins are drawn; soccer is left out because a drawn match is graded 0.5.`} />
    </Depth>
  );
}
