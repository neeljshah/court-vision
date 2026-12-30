// BarRows.tsx -- the one bar chart of the evidence pages: a titled figure whose rows are a label,
// a bar from zero and the value in text. Every value is printed, so the bars are decoration for a
// screen reader and the text is the alternative. Model and market keep the site's two series
// colours; everything else is neutral. HTML only, no hooks; it reflows at any width.
import { cn } from "@/lib/utils";

export type BarSeries = "model" | "market" | "plain" | "light";
export type BarRow = { label: string; note?: string; bars: Array<{ series?: BarSeries; name?: string; value: number; text: string }> };
export type BarChart = {
  /** States the finding. */
  title: string;
  /** What the bars measure, with the unit. */
  unit: string;
  /** What it shows, on which sample, and its main limit. */
  caption: string;
  rows: BarRow[];
  /** The value a full-width bar stands for; the largest value when absent. */
  max?: number;
};

const FILL: Record<BarSeries, string> = { model: "bg-s-model", market: "bg-s-market", plain: "bg-foreground/60", light: "bg-foreground/30" };

export function BarRows({ chart, level = 3, className }: { chart: BarChart; level?: 3 | 4; className?: string }) {
  const max = chart.max ?? Math.max(...chart.rows.flatMap((r) => r.bars.map((b) => b.value)));
  const Title = level === 3 ? "h3" : "h4";
  return (
    <figure className={cn("m-0", className)} data-testid="bar-rows">
      <Title className="m-0 text-sm font-semibold leading-snug text-foreground">{chart.title}</Title>
      <p className="mb-3 mt-1 text-xs text-muted-foreground">{chart.unit}</p>
      <ul className="m-0 flex list-none flex-col gap-3 p-0" role="list">
        {chart.rows.map((r) => (
          <li key={r.label} className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
            <span className="min-w-0 break-words text-foreground">
              {r.label}
              {r.note && <span className="block text-xs text-muted-foreground">{r.note}</span>}
            </span>
            <span className="flex min-w-0 flex-col justify-center gap-1">
              {r.bars.map((b, i) => (
                <span key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <span aria-hidden="true" className="block h-2.5 bg-surface-2">
                    <span className={cn("block h-full", FILL[b.series ?? "plain"])} style={{ width: `${max > 0 ? Math.min(100, (100 * b.value) / max) : 0}%` }} />
                  </span>
                  <span className="min-w-[4.5rem] text-right text-xs text-muted-foreground">
                    {b.name && <span>{b.name} </span>}
                    <span className="font-data tabular-nums text-foreground">{b.text}</span>
                  </span>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-3 text-xs leading-relaxed text-muted-foreground">{chart.caption}</figcaption>
    </figure>
  );
}
