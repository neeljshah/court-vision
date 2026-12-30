"use client";
import { useEffect, useRef, useState } from "react";
import { displayMeasurement as display, type LabField, type LabRow } from "@/lib/analytics/labTypes";
import { summarizeScatter } from "@/lib/analytics/scatterSummary";
import { ScatterSummary } from "./ScatterSummary";

/** Round axis ends for values far from zero; null keeps the usual bars from zero. A spread under 5% is not blown up. */
export function cutAxis(low: number, high: number): [number, number] | null {
  if (low <= high / 3 || high - low < high * .05) return null;
  const step = 10 ** Math.floor(Math.log10(high - low));
  const start = Math.floor(low / step) * step;
  return start > 0 ? [start, Math.ceil(high / step) * step] : null;
}

export function RankedPlot({ rows, field, onSelect }: { rows: LabRow[]; field: LabField; onSelect: (r: LabRow) => void }) {
  const numericRows = rows.filter(r => r.values[field.key] !== null && Number.isFinite(r.values[field.key]));
  const values = numericRows.map(r => r.values[field.key]!);
  // A median that comes with its 10th and 90th percentiles is drawn with that range behind it.
  const spread = (r: LabRow): [number, number] | null => field.key === "p50" && Number.isFinite(r.values.p10 ?? NaN) && Number.isFinite(r.values.p90 ?? NaN) ? [r.values.p10!, r.values.p90!] : null;
  const drawn = [...values, ...numericRows.flatMap(r => spread(r) || [])];
  const cut = cutAxis(Math.min(...drawn), Math.max(...drawn));
  const min = cut ? cut[0] : Math.min(0, ...values), max = cut ? cut[1] : Math.max(0, ...values);
  const span = max - min || 1; const zero = -min / span * 100;
  return <div className="lab-ranks"><div className="lab-axis"><span>{display(min, field)}</span><span>{field.label}</span><span>{display(max, field)}</span></div>
    {cut && <p className="cv-footnote lab-axis-note">The axis runs from {display(min, field)} to {display(max, field)} and does not start at 0, so read the dots by position.{numericRows.some(spread) ? " The line behind a dot runs from the 10th to the 90th percentile." : ""}</p>}
    {numericRows.slice(0, 16).map((r, i) => { const value = r.values[field.key]!; const at = (v: number) => (v - min) / span * 100, x = at(value), range = cut && spread(r);
      return <button key={r.id} className="lab-rank" onClick={() => onSelect(r)} aria-label={`Inspect ${r.label}: ${display(value, field)}`}>
        <span className="lab-rank-number">{i + 1}</span><span className="lab-rank-label" title={r.label}>{r.label}<small>{r.group}</small></span>
        {cut ? <span className="lab-rank-track lab-rank-dots">{range && <i className="lab-rank-range" style={{ left: `${at(range[0])}%`, width: `${at(range[1]) - at(range[0])}%` }} />}<i className="lab-rank-dot" style={{ left: `${x}%` }} /></span>
          : <span className="lab-rank-track"><i className="lab-zero" style={{ left: `${zero}%` }} /><i className={value < 0 ? "lab-bar-negative" : "lab-bar-positive"} style={{ left: `${Math.min(x, zero)}%`, width: `${Math.abs(x - zero)}%` }} /></span>}<b>{display(value, field)}</b>
      </button>;
    })}
    <p className="cv-footnote">Showing {Math.min(16, numericRows.length)} of {numericRows.length} matching numeric {numericRows.length === 1 ? "row" : "rows"}. Open a row to inspect all its fields. Rankings apply only to the published subset.</p>
  </div>;
}

function plotDomain(values: number[], field: LabField): [number, number] {
  const low = Math.min(...values), high = Math.max(...values);
  if (low !== high) return [low, high];
  const scale = field.unit === "percent" || field.unit === "pp" ? 100 : 1;
  const displayStep = 10 ** -(field.digits ?? 2) / scale;
  const padding = Math.max(Math.abs(low) * .05, displayStep * 2);
  return [low - padding, high + padding];
}

type NamedPoint = { id: string; x: number; y: number; text: string };
/** Names that fit beside their dot without touching another name, another dot or the plot edge. */
export function placeNames(points: NamedPoint[], left: number, right: number): NamedPoint[] {
  const taken: [number, number, number][] = [];
  return points.flatMap(point => {
    const width = point.text.length * 6.7;
    for (const x of [point.x + 9, point.x - 9 - width]) {
      if (x < left || x + width > right
        || taken.some(([a, b, y]) => a < x + width && b > x && Math.abs(y - point.y) < 13)
        || points.some(other => other !== point && other.x + 5 > x && other.x - 5 < x + width && Math.abs(other.y - point.y) < 10)) continue;
      taken.push([x, x + width, point.y]);
      return [{ ...point, x }];
    }
    return [];
  });
}

export function ScatterPlot({ rows, x, y, onSelect }: { rows: LabRow[]; x: LabField; y: LabField; onSelect: (r: LabRow) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const points = useRef(new Map<string, SVGCircleElement>());
  const [plotWidth, setPlotWidth] = useState(740);
  const [activePoint, setActivePoint] = useState("");
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const update = (width: number) => { if (width > 0) setPlotWidth(Math.round(width)); };
    update(node.getBoundingClientRect().width);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(entries => update(entries[0]?.contentRect.width || 0));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const data = summarizeScatter(rows, x.key, y.key), paired = data.pairedRows;
  if (!paired.length) return <div ref={container} className="lab-scatter"><ScatterSummary data={data} x={x} y={y} /><div className="cv-empty">No rows contain both selected measurements. The data table preserves missing values.</div></div>;
  const activeId = paired.some(r => r.id === activePoint) ? activePoint : paired[0].id;
  const xs = paired.map(r => r.values[x.key]!); const ys = paired.map(r => r.values[y.key]!);
  const [loX, hiX] = plotDomain(xs, x), [loY, hiY] = plotDomain(ys, y);
  const compact = plotWidth < 500, height = 280, right = compact ? 16 : 75, top = 24, bottom = 45;
  const ticks = compact ? [0, .5, 1] : [0, .25, .5, .75, 1];
  const yLabelWidth = Math.max(...ticks.map(t => display(hiY - t * (hiY - loY), y).length)) * 7 + 16;
  const left = compact ? Math.min(112, Math.max(70, yLabelWidth)) : 75;
  const innerWidth = Math.max(1, plotWidth - left - right), innerHeight = height - top - bottom;
  const px = (v: number) => left + (v - loX) / (hiX - loX || 1) * innerWidth;
  const py = (v: number) => top + (1 - (v - loY) / (hiY - loY || 1)) * innerHeight;
  // "FF (four-seam fastball)" prints as FF beside its dot; the full label stays in the dot's own name.
  const names = placeNames(paired.map(r => ({ id: r.id, x: px(r.values[x.key]!), y: py(r.values[y.key]!), text: r.label.replace(/ \([^)]*\)$/, "") })), left, plotWidth);
  const move = (index: number) => {
    const next = paired[Math.max(0, Math.min(index, paired.length - 1))];
    setActivePoint(next.id); points.current.get(next.id)?.focus();
  };
  return <div ref={container} className="lab-scatter"><ScatterSummary data={data} x={x} y={y} /><span className="lab-y-label">{y.label}</span><svg viewBox={`0 0 ${plotWidth} ${height}`} role="group" aria-label={`${y.label} against ${x.label}; inspect individual points or use the data table`}><title>{`${y.label} against ${x.label}`}</title>
    {ticks.map(t => <g key={t}><line x1={left} x2={plotWidth - right} y1={top + t * innerHeight} y2={top + t * innerHeight} stroke="var(--cv-line)" strokeDasharray="3 4" /><text x={left - 9} y={top + t * innerHeight + 4} textAnchor="end">{display(hiY - t * (hiY - loY), y)}</text><text x={left + t * innerWidth} y={height - 28} textAnchor={compact && t === 0 ? "start" : compact && t === 1 ? "end" : "middle"}>{display(loX + t * (hiX - loX), x)}</text></g>)}
    {paired.map((r, index) => <circle key={r.id} ref={node => { if (node) points.current.set(r.id, node); else points.current.delete(r.id); }} cx={px(r.values[x.key]!)} cy={py(r.values[y.key]!)} r="5" role="button" tabIndex={r.id === activeId ? 0 : -1} focusable="true" aria-label={`Inspect ${r.label}: ${x.label} ${display(r.values[x.key], x)}; ${y.label} ${display(r.values[y.key], y)}`} onFocus={() => setActivePoint(r.id)} onClick={() => { setActivePoint(r.id); onSelect(r); }} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(r); } else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(index + 1); } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(index - 1); } else if (e.key === "Home") { e.preventDefault(); move(0); } else if (e.key === "End") { e.preventDefault(); move(paired.length - 1); } }}><title>{`${r.label}: ${x.label} ${display(r.values[x.key], x)}; ${y.label} ${display(r.values[y.key], y)}`}</title></circle>)}
    <g className="lab-point-names" aria-hidden="true">{names.map(name => <text key={name.id} x={name.x} y={name.y + 4}>{name.text}</text>)}</g>
    <text x={plotWidth / 2} y={height - 6} textAnchor="middle">{x.label}</text>
  </svg><p className="cv-footnote">{names.length === paired.length ? "Every dot has its name beside it." : `${names.length} of ${paired.length} dots have room for a name. Point at a dot or open it to read the others.`}</p><p className="cv-footnote">Use Arrow keys to move through paired rows in the current row order; Home and End jump to the first and last point. Enter or Space opens a point.</p><p className="cv-footnote">{paired.length} paired {paired.length === 1 ? "row" : "rows"}. Axes span the selected data; constant measurements receive symmetric axis padding. This plot does not estimate a causal relationship or a fitted prediction.</p></div>;
}
