// HowToReadReliability.tsx -- explains a reliability chart with two bins of the chart itself: one
// whose interval excludes a zero gap and one with a visible gap whose interval does not.
// ReliabilityReading is the one-sentence reading of all series, from the file's own bin counts.
import type { ReliabilityBin, ReliabilitySeries } from "@/lib/analytics/calibrationReliability";
import { count, pct, sportName } from "./answerMath";
import "./page-answer.css";

type FullBin = ReliabilityBin & { binLo: number; binHi: number; meanP: number; meanY: number; gap: number; gapCi: readonly [number, number]; meanYCi: readonly [number, number] };

const isFull = (bin: ReliabilityBin): bin is FullBin =>
  !bin.lowN && [bin.binLo, bin.binHi, bin.meanP, bin.meanY, bin.gap, ...bin.gapCi, ...bin.meanYCi].every((value) => value !== null);

/** The widest-gap bin on each side of the test "does the gap interval exclude zero?". */
export function exampleBins(bins: readonly ReliabilityBin[]): { clear: FullBin | null; unclear: FullBin | null } {
  const sorted = bins.filter(isFull).sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));
  const excludesZero = (bin: FullBin) => bin.gapCi[0] > 0 || bin.gapCi[1] < 0;
  return { clear: sorted.find(excludesZero) ?? null, unclear: sorted.find((bin) => !excludesZero(bin)) ?? null };
}

const points = (value: number) => (Math.abs(value) * 100).toFixed(1);

function describe(bin: FullBin) {
  return `forecasts between ${pct(bin.binLo, 0)} and ${pct(bin.binHi, 0)} averaged ${pct(bin.meanP)}, and the outcome happened ${pct(bin.meanY)} of the time (95% interval ${pct(bin.meanYCi[0])} to ${pct(bin.meanYCi[1])}; ${count(bin.n)} ticks from ${count(bin.nGames)} games)`;
}

export function HowToReadReliability({ series }: { series: readonly ReliabilitySeries[] }) {
  const example = series.find((item) => item.side === "model" && !item.meta.lowPower);
  if (!example) return null;
  const { clear, unclear } = exampleBins(example.bins);
  return (
    <section className="pa-block" aria-labelledby="how-to-read-h">
      <h3 id="how-to-read-h">How to read a reliability chart</h3>
      <ol>
        <li>Go right to the forecast, then up to what happened. A point on the diagonal means the two agree. Below it, the forecast was too high; above it, too low.</li>
        {clear ? <li>A gap that stands out. {sportName(example.sport)} model: {describe(clear)}. The forecast was {points(clear.gap)} points too {clear.gap < 0 ? "high" : "low"}, and the interval on that gap excludes zero.</li> : null}
        {unclear ? <li>A gap that does not. Same model: {describe(unclear)}. That looks like {points(unclear.gap)} points, but the interval on the gap includes zero, so this sample cannot tell it from chance.</li> : null}
        <li>Look at the games, not the ticks. Ticks from one game share one result, so the intervals resample whole games. With this many bins, one or two can stand out by chance alone.</li>
      </ol>
    </section>
  );
}

/** One sentence under the chart: how many bins stand out, per sport and side. */
export function ReliabilityReading({ series }: { series: readonly ReliabilitySeries[] }) {
  const parts = series.flatMap(({ sport, side, diagnostics: d }) =>
    d.nSignificantBins === null || d.nEligibleBins === null ? [] : [`${sportName(sport)} ${side} ${d.nSignificantBins} of ${d.nEligibleBins}`]);
  const small = [...new Map(series.filter((item) => item.meta.lowPower).map((item) => [item.sport, item.meta.nGames])).entries()];
  const thin = series.reduce((sum, item) => sum + item.bins.filter((bin) => bin.lowN).length, 0);
  if (!parts.length) return null;
  return (
    <p className="pa-reading" data-testid="reliability-reading">
      What the charts show: among bins that hold at least {series[0]?.meta.minGamesPerBinFloor ?? "the published minimum of"} games, those whose gap interval excludes zero are {parts.join("; ")}.
      {thin ? ` ${thin} more ${thin === 1 ? "bin is" : "bins are"} drawn hollow because fewer games support ${thin === 1 ? "it" : "them"}; ${thin === 1 ? "it is" : "they are"} not counted, whatever the interval says.` : null}
      {small.map(([sport, games]) => ` ${sportName(sport)} has only ${count(games)} games, so read its bins with caution.`)}
      {" "}This counts bins against outcomes. It does not test the model against the market.
    </p>
  );
}
