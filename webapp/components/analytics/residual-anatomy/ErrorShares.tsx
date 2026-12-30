// ErrorShares -- share of all forecasts against share of the total error, by phase of the game and
// by the probability the model gave. Source: public/data/showcase/residual_anatomy.json segments.
import { Depth } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { bandName, count, pct, phaseName, sportName } from "@/components/charts/answerMath";
import type { ResidualAnatomyData, ResidualSegment, ResidualSport } from "@/lib/analytics/residualAnatomy";

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function shareRows(sport: ResidualSport, buckets: string[], key: (segment: ResidualSegment) => string, name: (bucket: string) => string): ChartRow[] {
  const sum = (items: ResidualSegment[], value: (segment: ResidualSegment) => number) => items.reduce((total, item) => total + value(item), 0);
  const forecasts = sum(sport.segments, (segment) => segment.n ?? 0);
  const error = sum(sport.segments, (segment) => segment.totalAbsResidualMass);
  if (!forecasts || !error) return [];
  return buckets.flatMap((bucket) => {
    const items = sport.segments.filter((segment) => key(segment) === bucket);
    if (!items.length) return [];
    const n = sum(items, (segment) => segment.n ?? 0);
    return [{ key: `${sport.sport}-${bucket}`, group: `${sportName(sport.sport)}, ${count(sport.nFiles)} games`, label: upper(name(bucket)), sub: `${count(n)} forecasts`, points: [
      { name: "Share of forecasts", value: n / forecasts, tone: "third" as const },
      { name: "Share of error", value: sum(items, (segment) => segment.totalAbsResidualMass) / error, tone: "model" as const }] }];
  });
}

/** Per sport, the row whose share of the error exceeds its share of forecasts the most. */
function heaviest(rows: ChartRow[]): string {
  const groups = [...new Set(rows.map((row) => row.group!))];
  const excess = (row: ChartRow) => row.points[1].value - row.points[0].value;
  return groups.map((group) => {
    const top = rows.filter((row) => row.group === group).reduce((best, row) => (excess(row) > excess(best) ? row : best));
    return `${group.split(",")[0]}, ${top.label.toLowerCase()}`;
  }).join("; ");
}

export function ErrorShares({ data }: { data: ResidualAnatomyData }) {
  const phases = data.sports.flatMap((sport) => shareRows(sport, sport.timeBuckets, (segment) => segment.timeBucket, phaseName));
  const bands = data.sports.flatMap((sport) => shareRows(sport, sport.probBuckets, (segment) => segment.probBucket, (band) => `forecast ${bandName(band)}`));
  if (!phases.length) return null;
  const format = (value: number) => pct(value);
  return <>
    <Depth id="phase-share-h" title="Error by phase of the game">
      <p>If every forecast missed by the same amount, the two marks in a row would line up, one above the other. Where the error mark is further right, that phase carries more than its share.</p>
      <RowChart id="phase-shares" rows={phases} format={format} axisLabel="Share of the sport's total (0.1 is 10%)"
        title={`Most error for its size: ${heaviest(phases)}`}
        caption="Error is the distance between the forecast and the result, added up. A phase in which little is decided yet can carry more without any fault in the forecast. No interval is published." />
    </Depth>
    <Depth id="band-share-h" title="Error by the probability the model gave">
      <RowChart id="band-shares" rows={bands} format={format} axisLabel="Share of the sport's total (0.1 is 10%)"
        title={`Most error for its size: ${heaviest(bands)}`}
        caption="The same totals, grouped by forecast. Forecasts near 50% must miss by about half, so a large share there is expected. A large share at forecasts near 0% or 100% means the model was sure and wrong." />
    </Depth>
  </>;
}
