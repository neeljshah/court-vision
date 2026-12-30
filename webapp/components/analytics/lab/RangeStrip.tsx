// One range drawn on its own scale: whisker from smallest to largest, box for the middle half,
// tick for the median. Decorative beside the same figures in words.
import type { RangeRow } from "@/lib/analytics/measurementRanges";
import { displayMeasurement } from "@/lib/analytics/labTypes";
import "./ranges.css";

export function RangeStrip({ range }: { range: RangeRow }) {
  const { min, max, q1, q3, median } = range.summary;
  if (min === null || max === null || q1 === null || q3 === null || median === null) return null;
  const at = (value: number) => max === min ? 100 : 4 + (value - min) / (max - min) * 192;
  return <svg className="range-strip" viewBox="0 0 200 18" preserveAspectRatio="none" aria-hidden="true">
    <line x1={at(min)} x2={at(max)} y1="9" y2="9" /><rect x={at(q1)} y="3" width={Math.max(1, at(q3) - at(q1))} height="12" /><line className="range-median" x1={at(median)} x2={at(median)} y1="1" y2="17" />
  </svg>;
}

export function RangeCells({ range, extremesOf = null }: { range: RangeRow; extremesOf?: number | null }) {
  const show = (value: number | null) => displayMeasurement(value, range.field);
  return <>
    {extremesOf !== null ? <td colSpan={2} data-label="Median">Not shown: top and bottom rows only, out of {extremesOf.toLocaleString("en-US")}</td> : <>
      <td data-label="Middle half"><RangeStrip range={range} /></td>
      <td data-label="Median"><b>{show(range.summary.median)}</b></td>
    </>}
    <td data-label="Lowest">{show(range.summary.min)}<small>{range.lowest}</small></td>
    <td data-label="Highest">{show(range.summary.max)}<small>{range.highest}</small></td>
  </>;
}
