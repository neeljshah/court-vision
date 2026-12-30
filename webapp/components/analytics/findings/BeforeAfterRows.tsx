// BeforeAfterRows.tsx -- one row per name with a ring for the first value, a dot for the second and a
// line between them. A thin wrapper over RowPlot: it computes the axis, says when the axis does not
// start at zero, and prints both values. The finding pages that use it keep their full table below.
import type { ReactNode } from "react";
import { RowPlot } from "@/components/analytics/novel/RowPlot";

export interface BeforeAfterRow { id: string; label: string; sub: string; from: number; to: number; /** Signed change as the file publishes it, in the unit of the axis. */ change: number }

export interface BeforeAfterRowsProps {
  id: string;
  title: string;
  axis: string;
  /** What the ring and the dot are. */
  names: [string, string];
  rows: BeforeAfterRow[];
  format: (value: number) => string;
  /** How the change is printed, without its sign; a change between two percentages is in points. */
  formatChange?: (size: number) => string;
  caption: ReactNode;
  source: string;
  /** A vertical line, for example the group average; the caption has to say what it is. */
  reference?: number;
  open?: number;
}

/** About four round steps that cover the values; unlike RowChart's axis, zero need not be on it. */
export function freeTicks(values: number[]): number[] {
  const low = Math.min(...values), high = Math.max(...values);
  const raw = (high - low || 1) / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((unit) => unit * power).find((unit) => unit >= raw * 0.999)!;
  const first = Math.floor(low / step + 1e-9), last = Math.ceil(high / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * step).toPrecision(8)));
}

export function BeforeAfterRows({ id, title, axis, names, rows, format, formatChange = format, caption, source, reference, open = 8 }: BeforeAfterRowsProps) {
  if (!rows.length) return null;
  const ticks = freeTicks([...rows.flatMap((row) => [row.from, row.to]), ...(reference === undefined ? [] : [reference])]);
  return <div style={{ maxWidth: 860 }}>
    <RowPlot
      id={id}
      title={title}
      axis={axis}
      ticks={ticks}
      tickText={String}
      source={source}
      zero={reference}
      open={open}
      legend={[{ mark: "ring", text: names[0] }, { mark: "fill", text: names[1] }, { mark: "range", text: "the change" }]}
      rows={rows.map((row) => ({
        id: row.id, label: row.label, sub: row.sub,
        points: [{ value: row.from, mark: "ring" }, { value: row.to, mark: "fill", lo: Math.min(row.from, row.to), hi: Math.max(row.from, row.to) }],
        text: <>{format(row.from)} to <strong>{format(row.to)}</strong> ({row.change < 0 ? "-" : "+"}{formatChange(Math.abs(row.change))})</>,
      }))}
      caption={<>{caption}{ticks[0] !== 0 ? ` The axis starts at ${ticks[0]}, not at zero.` : null}</>}
    />
  </div>;
}
