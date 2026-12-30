// GapChart -- model minus market on one shared scale: a dot for the gap, a bar for its 95% interval
// and the market at zero. Values are passed in from CANONICAL_FIGURES.json; nothing is typed here.
// HTML boxes, not SVG, so the labels keep their size on a phone. Server-safe, tokens only.
import type { ReactNode } from "react";
import type { CanonicalFigure } from "@/lib/canonicalFigures.server";

export type GapRow = Pick<CanonicalFigure, "key" | "gap" | "ci95">;
export type Scale = { lo: number; hi: number; at: (v: number) => number };

const f4 = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(4);

/** One scale for all rows: it always holds zero, with a little room at both ends. */
export function gapScale(rows: GapRow[]): Scale {
  const all = rows.flatMap((r) => [...(r.ci95 ?? []), r.gap ?? 0]);
  const lo0 = Math.min(0, ...all), hi0 = Math.max(0, ...all);
  const pad = (hi0 - lo0 || 1) * 0.06;
  const lo = lo0 - pad, hi = hi0 + pad;
  return { lo, hi, at: (v) => (100 * (v - lo)) / (hi - lo) };
}

export function GapStrip({ row, scale, label }: { row: GapRow; scale: Scale; label: string }) {
  if (row.gap == null || !row.ci95) return <span className="text-xs text-stale">no interval recorded</span>;
  const [a, b] = row.ci95;
  return (
    <span role="img" data-testid="gap-strip" className="relative block h-5 w-full"
      aria-label={`${label}: gap ${f4(row.gap)}, 95% interval ${f4(a)} to ${f4(b)}, market at zero`}>
      <span aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-s-market" style={{ left: `${scale.at(0)}%` }} />
      <span aria-hidden className="absolute top-1/2 h-1 -translate-y-1/2 bg-s-model opacity-50" style={{ left: `${scale.at(a)}%`, width: `${scale.at(b) - scale.at(a)}%` }} />
      <span aria-hidden className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-s-model" style={{ left: `${scale.at(row.gap)}%` }} />
    </span>
  );
}

/** The words under the strips: which side is which. */
export function GapAxis({ scale, market = "closing price" }: { scale: Scale; market?: string }) {
  const zero = scale.at(0);
  return (
    <span aria-hidden className="relative block h-9 w-full text-[11px] leading-tight text-muted-foreground">
      <span className="absolute top-0 whitespace-nowrap text-s-market" style={{ left: `${zero}%`, transform: zero < 12 ? undefined : "translateX(-50%)" }}>0 = {market}</span>
      <span className="absolute bottom-0 right-0 whitespace-nowrap">my model worse &gt;</span>
    </span>
  );
}

export type GapChartRow = GapRow & { label: string; note: string };

/** A titled chart with its own scale. The title states the finding, the caption states the limit. */
export function GapChart({ title, rows, caption, market }: { title: string; rows: GapChartRow[]; caption: ReactNode; market?: string }) {
  const scale = gapScale(rows);
  return (
    <figure className="m-0 border border-border bg-card p-4" data-testid="gap-chart">
      <h3 className="m-0 text-base font-semibold text-foreground">{title}</h3>
      <ul className="m-0 mt-3 grid list-none gap-3 p-0">
        {rows.map((r) => (
          <li key={r.key}>
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <b className="font-semibold text-foreground">{r.label}</b>
              <span className="font-data text-xs text-muted-foreground">{r.gap != null ? f4(r.gap) : "--"}, {r.note}</span>
            </span>
            <GapStrip row={r} scale={scale} label={r.label} />
          </li>
        ))}
      </ul>
      <GapAxis scale={scale} market={market} />
      <figcaption className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Gap in Brier score (mean squared error of a probability). Dot: the gap. Bar: its 95% interval. {caption}
      </figcaption>
    </figure>
  );
}
