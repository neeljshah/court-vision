// PaperReliabilityCurves.tsx -- forecast against outcome, drawn from the bins a published file already
// holds, for the paper figures whose file has no chart image. Server component, no client JS. The bin
// table under the drawing is the text alternative.
import { linePath, linear } from "@/components/analytics/charts/scale";
import { loadArtifact } from "@/lib/showcase.server";

type R = Record<string, any>;
type Point = { p: number; y: number; n: number };
type Series = { name: string; side: "model" | "market"; points: Point[] };
type Curves = { title: string; unit: string; lo: 0 | 0.5; sample: (a: R) => string; panels: (a: R) => { name: string; series: Series[] }[] };

const n0 = (n: number) => n.toLocaleString("en-US");
const murphy = (side: R): Point[] => side.bins.map((b: R) => ({ p: b.mean_p, y: b.mean_y, n: b.n }));
const prices = (sport: R): Point[] => sport.buckets.map((b: R) => ({ p: b.impl, y: b.real, n: b.n }));

export const CURVES: Record<string, Curves> = {
  murphy_decomposition: {
    title: "Baseball curves run closer to the diagonal; every soccer point lies above it",
    unit: "rows",
    lo: 0,
    sample: a => `${n0(a.sports.mlb.n_rows)} baseball rows and ${n0(a.sports.soccer_intl.n_rows)} soccer rows, scored for both model and market`,
    panels: a => ([["Baseball (MLB)", a.sports.mlb], ["International soccer", a.sports.soccer_intl]] as const).map(([name, s]) => ({
      name, series: [{ name: "Model", side: "model", points: murphy(s.model_prob) }, { name: "Market", side: "market", points: murphy(s.market_prob) }],
    })),
  },
  market_favorite_longshot: {
    title: "Strong tennis favorites won slightly more often than their price implied; baseball shows no steady pattern",
    unit: "matches or games",
    lo: 0.5,
    sample: a => `${n0(a.sports.tennis.n_total)} tennis matches and ${n0(a.sports.mlb.n_total)} baseball games`,
    panels: a => ([["Tennis, match winner", a.sports.tennis], ["Baseball, moneyline", a.sports.mlb]] as const).map(([name, s]) => ({
      name, series: [{ name: "Closing price", side: "market", points: prices(s) }],
    })),
  },
};

const SIZE = 320, LEFT = 46, RIGHT = 12, TOP = 10, BOTTOM = 44;
const pct = (v: number, digits = 0) => `${(v * 100).toFixed(digits)}%`;

/** The drawn panels and their bin table, or null when this file holds no bins or is not staged. */
export function reliabilityCurves(id: string) {
  const spec = CURVES[id];
  const file = spec && loadArtifact(id);
  return file ? { spec, sample: spec.sample(file), panels: spec.panels(file) } : null;
}

export function PaperReliabilityCurves({ curves }: { curves: NonNullable<ReturnType<typeof reliabilityCurves>> }) {
  const { spec, panels } = curves;
  const sx = linear(spec.lo, 1, LEFT, SIZE - RIGHT), sy = linear(spec.lo, 1, SIZE - BOTTOM, TOP);
  const ticks = spec.lo ? [0.5, 0.6, 0.7, 0.8, 0.9, 1] : [0, 0.25, 0.5, 0.75, 1];
  const largest = Math.max(...panels.flatMap(panel => panel.series.flatMap(s => s.points.map(point => point.n))));
  return (
    <div data-testid="paper-curves">
      <div className="paper-curves">
        {panels.map(panel => (
          <div key={panel.name}>
            <p className="paper-curves-name">{panel.name}</p>
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`${panel.name}: mean forecast against outcome rate. The values are in the table below.`}>
              {ticks.map(t => (
                <g key={t}>
                  <line x1={sx(spec.lo)} x2={sx(1)} y1={sy(t)} y2={sy(t)} stroke="var(--rule)" />
                  <text x={sx(t)} y={SIZE - BOTTOM + 17} textAnchor={t === 1 ? "end" : "middle"}>{pct(t)}</text>
                  <text x={LEFT - 7} y={sy(t) + 4} textAnchor="end">{pct(t)}</text>
                </g>
              ))}
              <line x1={sx(spec.lo)} y1={sy(spec.lo)} x2={sx(1)} y2={sy(1)} stroke="var(--ink-3)" strokeDasharray="4 4" />
              {panel.series.map(s => {
                const color = s.side === "model" ? "var(--series-1)" : "var(--series-2)";
                return (
                  <g key={s.name}>
                    <path d={linePath(s.points.map(point => ({ x: point.p, y: point.y })), sx, sy)} fill="none" stroke={color} strokeWidth="2" strokeDasharray={s.side === "market" ? "6 3" : undefined} />
                    {s.points.map(point => <circle key={point.p} cx={sx(point.p)} cy={sy(point.y)} r={2.5 + 4 * Math.sqrt(point.n / largest)} fill={color} />)}
                  </g>
                );
              })}
              <text x={(LEFT + SIZE - RIGHT) / 2} y={SIZE - 6} textAnchor="middle">Mean forecast probability</text>
              <text x={-(TOP + SIZE - BOTTOM) / 2} y={11} transform="rotate(-90)" textAnchor="middle">Outcome rate</text>
            </svg>
          </div>
        ))}
      </div>
      <p className="paper-curves-key">
        {panels[0].series.map(s => <span key={s.name}><i data-side={s.side} aria-hidden="true" />{s.name}</span>)}
        <span><i data-side="equal" aria-hidden="true" />Forecast equals outcome</span>
        <span>A larger dot holds more {spec.unit}.{spec.lo ? " Both axes start at 50%." : ""}</span>
      </p>
      <details className="paper-table">
        <summary>The values behind the dots</summary>
        <table>
          <thead><tr><th scope="col">Curve</th><th scope="col">Mean forecast</th><th scope="col">Outcome rate</th><th scope="col">n ({spec.unit})</th></tr></thead>
          <tbody>
            {panels.flatMap(panel => panel.series.flatMap(s => s.points.map(point => (
              <tr key={`${panel.name}-${s.name}-${point.p}`}>
                <th scope="row" className="paper-cell-prose">{panel.name}, {s.name.toLowerCase()}</th><td>{pct(point.p, 1)}</td><td>{pct(point.y, 1)}</td><td>{n0(point.n)}</td>
              </tr>
            ))))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
