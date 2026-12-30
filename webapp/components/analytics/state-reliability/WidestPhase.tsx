// WidestPhase -- for each sport, the phase where the model's average gap is largest, split into what
// each forecast range adds to it (n x gap / n of the phase). Source: state_conditioned_calibration.json.
import { Depth } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { bandName, count, phaseName, sportName, weightedGap } from "@/components/charts/answerMath";
import type { StateReliabilitySport } from "@/lib/analytics/stateReliability";

export function widestPhase(sport: StateReliabilitySport): { phase: string; gap: number; n: number; rows: ChartRow[] } | null {
  const model = sport.rows.filter((row) => row.source === "model");
  const phases = sport.timeBuckets.map((phase) => ({ phase, gap: weightedGap(model.filter((row) => row.timeBucket === phase)) ?? 0 }));
  const top = phases.sort((a, b) => b.gap - a.gap)[0];
  if (!top) return null;
  const cells = model.filter((row) => row.timeBucket === top.phase).sort((a, b) => a.meanP - b.meanP);
  const n = cells.reduce((sum, row) => sum + row.n, 0);
  return { ...top, n, rows: cells.map((row) => ({
    key: `${sport.sport}-${row.probabilityBucket}`, group: `${sportName(sport.sport)}, ${phaseName(top.phase)}, ${count(n)} forecasts`,
    label: `Forecast ${bandName(row.probabilityBucket)}`, sub: `${count(row.n)} forecasts`,
    points: [{ name: "Added to the phase's average gap", value: (100 * row.n * Math.abs(row.calibrationError)) / n }],
  })) };
}

export function WidestPhase({ sports }: { sports: StateReliabilitySport[] }) {
  const found = sports.flatMap((sport) => { const top = widestPhase(sport); return top ? [{ sport: sport.sport, ...top }] : []; });
  const title = found.map(({ sport, phase, gap, rows }) => {
    const lead = rows.reduce((best, row) => (row.points[0].value > best.points[0].value ? row : best));
    return `${sportName(sport)}, ${phaseName(phase)}: ${lead.label.toLowerCase().replace("forecast ", "forecasts of ")} add ${lead.points[0].value.toFixed(1)} of the ${(gap * 100).toFixed(1)} points`;
  }).join("; ");
  return (
    <Depth id="widest-h" title="What makes the widest phase wide">
      <p>An average can hide one crowded range of forecasts. These rows split the phase with the model&apos;s largest gap by the probability the model gave.</p>
      <RowChart id="widest-phase" rows={found.flatMap((item) => item.rows)} format={(value) => value.toFixed(1)} axisLabel="Percentage points added to the average gap" title={title}
        caption="The rows of a sport add up to the average gap of that phase. A range counts for more when it is further off or holds more forecasts. No interval is published for these cells, and forecasts from one game share one result." />
    </Depth>
  );
}
