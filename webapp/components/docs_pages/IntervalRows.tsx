// IntervalRows.tsx -- differences with their 95% intervals on one scale that always holds zero.
// Each row prints its own numbers, so the drawn track is hidden from screen readers. The text is
// HTML, not SVG, so it keeps its size on a phone. Server component, tokens only.
export type IntervalRow = { label: string; n: number; gap: number; lo: number; hi: number; note?: string };

export const signed = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(4)}`;

/** heading: h2 when the chart stands right under the page title, so no heading level is skipped. */
export function IntervalRows({ title, rows, caption, unit, heading: Heading = "h3" }: { title: string; rows: IntervalRow[]; caption: string; unit: string; heading?: "h2" | "h3" }) {
  const lo = Math.min(0, ...rows.map((r) => r.lo));
  const hi = Math.max(0, ...rows.map((r) => r.hi));
  const pad = (hi - lo) * 0.04 || 0.001;
  const at = (v: number) => `${(((v - lo + pad) / (hi - lo + 2 * pad)) * 100).toFixed(2)}%`;
  return (
    <figure className="m-0 border border-border bg-card p-3 sm:p-4">
      <Heading className="m-0 text-sm font-semibold text-foreground">{title}</Heading>
      <ul className="m-0 mt-3 grid list-none gap-3 p-0">
        {rows.map((r) => (
          <li key={r.label} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-4">
            <div className="text-sm text-foreground">
              {r.label}
              <span className="block font-data text-xs tabular text-muted-foreground">{r.n.toLocaleString("en-US")} games</span>
            </div>
            <div>
              <div aria-hidden="true" className="relative h-5 bg-surface-2">
                <div className="absolute inset-y-0 w-px bg-muted-foreground" style={{ left: at(0) }} />
                <div className="absolute top-1/2 h-1 -translate-y-1/2 bg-s-model" style={{ left: at(r.lo), right: `calc(100% - ${at(r.hi)})` }} />
                <div className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-s-model" style={{ left: at(r.gap) }} />
              </div>
              <div className="mt-1 font-data text-xs tabular text-muted-foreground">
                <span className="text-foreground">{signed(r.gap)}</span> ({signed(r.lo)} to {signed(r.hi)}){r.note ? `, ${r.note}` : ""}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="m-0 mt-3 text-xs text-muted-foreground">Scale: {unit}. The thin upright line is zero, no difference. To its right the model is worse.</p>
      <figcaption className="mt-2 text-xs leading-relaxed text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}
