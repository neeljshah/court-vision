// ReliabilityBins.tsx -- calibration diagram (inline SVG, DESIGN tokens only).
//
// Predicted probability (x) vs observed frequency (y), against the 45-degree line on which the two
// agree (grey dashed). Both axes cover the same range: 0 to 1, or the tenths around the bins when
// they fill half of that or less; the axis titles then say so. Model bins render amber and solid
// (--s-model), market bins blue and dashed (--s-market); a bin's row count n shows on
// hover via a native <title> (the only interactivity DESIGN allows).
//
// Pure presentational server component: no deps, no recharts, no hooks. Sits
// inside a <Panel>; caller supplies the PanelHead + receipt chip. ASCII only.

export interface ReliabilityBin {
  p: number; // mean predicted prob in the bin (0..1)
  y: number; // observed frequency in the bin (0..1)
  n: number; // rows in the bin (hover detail; not fabricated)
  source: "model" | "market";
}

export interface ReliabilityBinsProps {
  bins: ReliabilityBin[];
  width?: number;
  height?: number;
}

const PAD = { l: 44, r: 14, t: 10, b: 42 };
const FONT = { fontSize: 11 };

const SRC_COLOR: Record<ReliabilityBin["source"], string> = {
  model: "hsl(var(--s-model))",
  market: "hsl(var(--s-market))",
};

/** Same low and high end for both axes, in whole tenths. */
export function binRange(bins: ReliabilityBin[]): [number, number] {
  const values = bins.flatMap((b) => [b.p, b.y]);
  const lo = Math.max(0, Math.floor(Math.min(...values) * 10 + 1e-9) / 10);
  const hi = Math.min(1, Math.ceil(Math.max(...values) * 10 - 1e-9) / 10);
  return hi - lo > 0 && hi - lo <= 0.5 ? [lo, hi] : [0, 1];
}

/** 0 -> "0", 0.25 -> ".25", 1 -> "1". */
export const tickLabel = (t: number) => (t === 0 || t === 1 ? String(t) : t.toFixed(2).slice(1));

export function ReliabilityBins({
  bins,
  width = 260,
  height = 260,
}: ReliabilityBinsProps) {
  const plotW = width - PAD.l - PAD.r;
  const plotH = height - PAD.t - PAD.b;
  if (!bins || bins.length === 0) {
    return (
      <span className="font-data text-[10px] text-faint">
        no calibration bins for this surface
      </span>
    );
  }

  const [lo, hi] = binRange(bins);
  const whole = lo === 0 && hi === 1;
  const ticks = whole ? [0, 0.25, 0.5, 0.75, 1] : Array.from({ length: Math.round((hi - lo) * 10) + 1 }, (_, i) => Math.round(lo * 10 + i) / 10);
  const at = (v: number) => (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo);
  // probability -> pixel space; y inverted (low end at the bottom).
  const px = (p: number) => PAD.l + at(p) * plotW;
  const py = (v: number) => PAD.t + (1 - at(v)) * plotH;
  const span = whole ? "" : `, ${tickLabel(lo)} to ${tickLabel(hi)} only`;
  const bySource = (s: ReliabilityBin["source"]) =>
    bins
      .filter((b) => b.source === s)
      .slice()
      .sort((a, b) => a.p - b.p);

  const line = (pts: ReliabilityBin[]) =>
    pts
      .map((b, i) => `${i === 0 ? "M" : "L"}${px(b.p).toFixed(1)},${py(b.y).toFixed(1)}`)
      .join(" ");

  // The label carries the bin values: role="img" hides the per-point titles from screen readers.
  const values = (["model", "market"] as const)
    .map((s) => [s, bySource(s)] as const)
    .filter(([, pts]) => pts.length > 0)
    .map(([s, pts]) => `${s} ${pts.map((b) => `${b.p.toFixed(2)} predicted, ${b.y.toFixed(2)} observed`).join("; ")}`)
    .join(". ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`calibration diagram: predicted probability vs observed frequency${whole ? "" : `, both axes from ${lo} to ${hi}`}. ${values}.`}
      className="max-w-full"
    >
      {/* grid + axis ticks */}
      {ticks.map((t) => (
        <g key={`g${t}`}>
          <line
            x1={px(t)}
            y1={PAD.t}
            x2={px(t)}
            y2={PAD.t + plotH}
            stroke="hsl(var(--border))"
            strokeWidth={1}
          />
          <line
            x1={PAD.l}
            y1={py(t)}
            x2={PAD.l + plotW}
            y2={py(t)}
            stroke="hsl(var(--border))"
            strokeWidth={1}
          />
          <text
            x={px(t)}
            y={PAD.t + plotH + 15}
            textAnchor="middle"
            fill="hsl(var(--faint))"
            className="font-data"
            style={FONT}
          >
            {tickLabel(t)}
          </text>
          <text
            x={PAD.l - 6}
            y={py(t) + 4}
            textAnchor="end"
            fill="hsl(var(--faint))"
            className="font-data"
            style={FONT}
          >
            {tickLabel(t)}
          </text>
        </g>
      ))}

      {/* forecast equals outcome */}
      <line
        x1={px(lo)}
        y1={py(lo)}
        x2={px(hi)}
        y2={py(hi)}
        stroke="hsl(var(--muted-foreground))"
        strokeWidth={1.25}
        strokeDasharray="4 3"
      />

      {/* per-source polyline + dots */}
      {(["market", "model"] as const).map((s) => {
        const pts = bySource(s);
        if (pts.length === 0) return null;
        return (
          <g key={s}>
            {pts.length > 1 && (
              <path d={line(pts)} fill="none" stroke={SRC_COLOR[s]} strokeWidth={2} strokeDasharray={s === "market" ? "6 3" : undefined} />
            )}
            {pts.map((b, i) => (
              <circle
                key={`${s}${i}`}
                cx={px(b.p)}
                cy={py(b.y)}
                r={4}
                fill={SRC_COLOR[s]}
              >
                <title>{`${s}: predicted ${b.p.toFixed(3)}, observed ${b.y.toFixed(3)}, n=${b.n}`}</title>
              </circle>
            ))}
          </g>
        );
      })}

      {/* axis microlabels */}
      <text
        x={PAD.l + plotW / 2}
        y={height - 6}
        textAnchor="middle"
        fill="hsl(var(--muted-foreground))"
        className="microlabel"
        style={FONT}
      >
        {`PREDICTED${span}`}
      </text>
      <text
        x={11}
        y={PAD.t + plotH / 2}
        transform={`rotate(-90 11 ${PAD.t + plotH / 2})`}
        textAnchor="middle"
        fill="hsl(var(--muted-foreground))"
        className="microlabel"
        style={FONT}
      >
        {`OBSERVED${span}`}
      </text>
    </svg>
  );
}
