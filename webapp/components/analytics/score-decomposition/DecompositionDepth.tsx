// DecompositionDepth -- two charts above the audit table: how the model's extra Brier score splits
// into calibration and separation, and how much each forecast range adds to the reliability part.
// Sources: public/data/showcase/murphy_decomposition.json and calibration_stability.json.
import { Depth, Fold, PlainTable } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { count, pct, sportName } from "@/components/charts/answerMath";
import { loadCalibrationReliability, type ReliabilitySeries } from "@/lib/analytics/calibrationReliability";
import type { DecompositionSport } from "@/lib/analytics/scoreDecomposition";

export function GapParts({ sports, games }: { sports: DecompositionSport[]; games: Record<string, number> }) {
  const rows = sports.flatMap(({ sport, rows: sides }): ChartRow[] => {
    const model = sides.find((row) => row.side === "model");
    const market = sides.find((row) => row.side === "market");
    if (model?.reliability == null || market?.reliability == null || model.resolution === null || market.resolution === null) return [];
    const group = `${sportName(sport)}, ${count(games[sport])} games, ${count(model.n)} forecasts`;
    return [
      { key: `${sport}-separation`, group, label: "Separation", sub: "telling likely from unlikely", points: [{ name: "Added to the model's score", value: market.resolution - model.resolution }] },
      { key: `${sport}-calibration`, group, label: "Calibration", sub: "forecast against what happened", points: [{ name: "Added to the model's score", value: model.reliability - market.reliability }] },
      ...(model.remainder === null || market.remainder === null ? [] : [{ key: `${sport}-remainder`, group, label: "Left over", sub: "what ten bins cannot split", points: [{ name: "Added to the model's score", value: market.remainder - model.remainder }] }]),
    ];
  });
  const value = (key: string) => rows.find((row) => row.key === key)?.points[0].value ?? 0;
  const larger = sports.map(({ sport }) => `${sportName(sport)}: ${value(`${sport}-separation`) > value(`${sport}-calibration`) ? "separation" : "calibration"} is the larger part`).join("; ");
  return (
    <Depth id="gap-parts-h" title="Where the gap comes from">
      <RowChart id="gap-parts" rows={rows} signed axisLabel="Brier points the model gives away to the market"
        title={larger}
        caption="Each dot is a difference between the model's part and the market's part of the score. Uncertainty is the same for both and drops out. The rows of a sport add up to its whole gap in Brier score. No interval is published for the parts, and the soccer split is approximate because a drawn match is graded 0.5." />
    </Depth>
  );
}

/** Each bin's share of the reliability term: n x (mean forecast - observed)^2 / all n. */
export function binContributions(series: ReliabilitySeries): number[] {
  const total = series.bins.reduce((sum, bin) => sum + (bin.n ?? 0), 0);
  return series.bins.map((bin) => total && bin.meanP !== null && bin.meanY !== null ? ((bin.n ?? 0) * (bin.meanP - bin.meanY) ** 2) / total : 0);
}

export function BinContributions() {
  const all = loadCalibrationReliability();
  const sports = [...new Set(all.map((item) => item.sport))];
  return (
    <Depth id="bins-h" title="Which forecasts miss">
      <p>The reliability part is a sum over ten forecast ranges. These charts show what each range adds: a range matters when its forecasts are far from what happened and there are many of them.</p>
      {sports.map((sport) => {
        const model = all.find((item) => item.sport === sport && item.side === "model");
        const market = all.find((item) => item.sport === sport && item.side === "market");
        if (!model || !market) return null;
        const [ours, theirs] = [binContributions(model), binContributions(market)];
        const top = ours.indexOf(Math.max(...ours));
        const range = (index: number) => `${pct(model.bins[index].binLo ?? 0, 0)} to ${pct(model.bins[index].binHi ?? 0, 0)}`;
        const share = ours[top] / ours.reduce((sum, value) => sum + value, 0);
        return <div key={sport}><RowChart id={`bins-${sport}`} axisLabel="Added to the reliability part (Brier points)" format={(value) => value.toFixed(5)}
          title={`${sportName(sport)}: forecasts of ${range(top)} add the most to the model's miss, ${pct(share, 0)} of it`}
          rows={model.bins.map((bin, index) => ({
            key: `${sport}-${index}`, label: range(index), sub: `games: ${count(bin.nGames)} model, ${count(market.bins[index]?.nGames)} market`,
            points: [{ name: "Model", value: ours[index], tone: "model" as const }, { name: "Market", value: theirs[index] ?? 0, tone: "market" as const }],
          }))}
          caption={`Computed from the published bins of ${count(model.meta.nGames)} games (${count(model.meta.nRows)} forecasts). Model and market are each sorted into bins by their own forecast, so a row does not hold the same moments for both. Games are counted per bin, and one game can sit in several bins. No interval is published for these parts.`} />
          <Fold summary={`${sportName(sport)}: the model's ten ranges as a table`}>
            <PlainTable title={`${sportName(sport)}, model`} head={["Forecast range", "Forecasts", "Games", "Average forecast", "What happened", "Added to the miss (approximate)"]}
              rows={model.bins.map((bin, index) => [range(index), count(bin.n), `${count(bin.nGames)}${bin.lowN ? " (under the floor)" : ""}`, bin.meanP === null ? "not published" : pct(bin.meanP), bin.meanY === null ? "not published" : pct(bin.meanY), ours[index].toFixed(5)])} />
            <p className="pa-reading">Approximate because the published averages are rounded to four decimals.{sport === "soccer_intl" ? " A draw counts as half in what happened." : ""}</p>
          </Fold></div>;
      })}
    </Depth>
  );
}
