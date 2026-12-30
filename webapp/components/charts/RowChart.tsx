// RowChart.tsx -- one row per measurement on one shared horizontal axis: dots for values, a bar for
// a 95% interval, zero marked when it is in range. HTML, not SVG, so the text keeps its size on a
// phone and every value is printed beside its marks (the marks are hidden from screen readers).
// Colour follows the entity (lib/palette.ts: model = slot 1, market = slot 2) and so does shape.
import type { ReactNode } from "react";
import "./row-chart.css";

export type RowPoint = { name: string; value: number; tone?: "model" | "market" | "third" };
export type ChartRow = { key: string; group?: string; label: string; sub?: string; points: RowPoint[]; ci?: readonly [number, number] | null };

export interface RowChartProps {
  id: string;
  /** Says what the chart shows as a finding; callers compute it from the rows. */
  title: ReactNode;
  axisLabel: string;
  rows: ChartRow[];
  /** What is drawn, on which sample, and the main limit. */
  caption: ReactNode;
  format?: (value: number) => string;
  /** Prefix positive values with "+": for gaps, not for scores. */
  signed?: boolean;
  ends?: [string, string];
}

/** About four round ticks that cover [low, high]; zero is always inside. */
export function axisTicks(low: number, high: number): number[] {
  const lo = Math.min(0, low);
  const hi = Math.max(0, high);
  const raw = (hi - lo || 1) / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((unit) => unit * power).find((unit) => unit >= raw * 0.999)!;
  const first = Math.floor(lo / step + 1e-9);
  const last = Math.ceil(hi / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * step).toPrecision(8)));
}

/** A mark is 11px wide and the track 270px on a phone: closer than this, two marks cover each other. */
const TOUCH = 0.045;
const STEP = 13;

/** Vertical offsets in px for one row: marks that would cover each other are set one above the other. */
export function markOffsets(values: number[], span: number): number[] {
  const order = values.map((_, index) => index).sort((a, b) => values[a] - values[b]);
  const offsets = values.map(() => 0);
  for (let start = 0; start < order.length;) {
    let end = start + 1;
    while (end < order.length && values[order[end]] - values[order[end - 1]] < TOUCH * span) end += 1;
    order.slice(start, end).sort((a, b) => a - b).forEach((index, place) => { offsets[index] = (place - (end - start - 1) / 2) * STEP; });
    start = end;
  }
  return offsets;
}

export function RowChart({ id, title, axisLabel, rows, caption, format = (value) => value.toFixed(4), signed = false, ends }: RowChartProps) {
  if (!rows.length) return null;
  const values = rows.flatMap((row) => [...row.points.map((point) => point.value), ...(row.ci ?? [])]);
  const ticks = axisTicks(Math.min(...values), Math.max(...values));
  const low = ticks[0];
  const span = ticks[ticks.length - 1] - low;
  const at = (value: number) => `${(((value - low) / span) * 100).toFixed(3)}%`;
  const show = (value: number) => (signed && value > 0 ? "+" : "") + format(value);
  const names = [...new Map(rows.flatMap((row) => row.points).map((point) => [point.name, point.tone ?? "model"])).entries()];
  const groups = [...new Set(rows.map((row) => row.group ?? ""))];
  const hasInterval = rows.some((row) => row.ci);
  const offsets = new Map(rows.map((row) => [row, markOffsets(row.points.map((point) => point.value), span)]));
  const stacked = [...offsets.values()].some((row) => row.some(Boolean));
  const narrow = rows.filter((row) => row.ci && row.ci[1] - row.ci[0] < TOUCH * span).length;
  return (
    <figure className="rc" aria-labelledby={`${id}-title`} data-chart={id}>
      <h3 id={`${id}-title`} className="rc-title">{title}</h3>
      <p className="rc-legend">
        {names.map(([name, tone]) => <span key={name}><i className="rc-key" data-tone={tone} aria-hidden />{name}</span>)}
        {hasInterval ? <span><i className="rc-key-ci" aria-hidden />95% interval</span> : null}
        {stacked ? <span>Marks that would overlap are set one above the other; only left to right counts.</span> : null}
      </p>
      {groups.map((group) => (
        <div key={group}>
          {group ? <p className="rc-group">{group}</p> : null}
          <ul className="rc-rows">
            {rows.filter((row) => (row.group ?? "") === group).map((row) => (
              <li key={row.key} className="rc-row" data-row={row.key}>
                <span className="rc-label">{row.label}{row.sub ? <small> {row.sub}</small> : null}</span>
                <span className="rc-track" aria-hidden style={{ minHeight: Math.max(...offsets.get(row)!) >= STEP ? 2 * Math.max(...offsets.get(row)!) + 16 : undefined }}>
                  {ticks.map((tick) => <span key={tick} className={tick === 0 ? "rc-grid rc-zero" : "rc-grid"} style={{ left: at(tick) }} />)}
                  {row.ci ? <span className="rc-ci" style={{ left: at(row.ci[0]), width: `${(((row.ci[1] - row.ci[0]) / span) * 100).toFixed(3)}%` }} /> : null}
                  {row.points.map((point, index) => <span key={point.name} className="rc-dot" data-tone={point.tone ?? "model"} style={{ left: at(point.value), top: offsets.get(row)![index] ? `calc(50% + ${offsets.get(row)![index]}px)` : undefined }} />)}
                </span>
                <span className="rc-value">
                  {row.points.map((point) => <span key={point.name}>{names.length > 1 ? `${point.name} ` : <span className="sr-only">{point.name} </span>}<b>{show(point.value)}</b></span>)}
                  {row.ci ? <span>[{show(row.ci[0])}, {show(row.ci[1])}]</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="rc-row rc-axis" aria-hidden>
        <span />
        <span className="rc-track">{ticks.map((tick) => <span key={tick} className="rc-tick" style={{ left: at(tick) }}>{Number(tick.toPrecision(6)).toString()}</span>)}</span>
        <span />
      </div>
      <p className="rc-axis-label">{ends ? <span>&larr; {ends[0]}</span> : null}<span>{axisLabel}</span>{ends ? <span>{ends[1]} &rarr;</span> : null}</p>
      <figcaption className="rc-caption">{caption}{narrow ? ` In ${narrow} of ${rows.length} rows the interval is about as narrow as its dot, so the line can be hidden: read it from the figures beside the row.` : null}</figcaption>
    </figure>
  );
}
