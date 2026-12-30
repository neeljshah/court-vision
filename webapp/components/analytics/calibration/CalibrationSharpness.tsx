"use client";
// CalibrationSharpness -- forecast counts per probability bin, model and market side by side on one
// axis, with its table view (P4.3). On a phone the same bars are drawn on a narrower canvas and the
// axis names every second bin edge, so no bar is cut off.
import { Fold } from "@/components/charts/PageDepth";
import { useNarrow } from "@/components/charts/useNarrow";
import type { ReliabilitySeries } from "@/lib/analytics/calibrationReliability";
import { SERIES_VAR } from "@/lib/palette";

const SPORT: Record<string, string> = { mlb: "MLB", soccer_intl: "International soccer" };
const pct = (v: number | null) => `${Math.round((v ?? 0) * 100)}%`;
const side = (name: string) => (name === "model" ? "Model" : "Market");

export function CalibrationSharpness({ series, sport }: { series: ReliabilitySeries[]; sport: string }) {
  const narrow = useNarrow();
  const pair = series.filter((s) => s.sport === sport);
  const bins = pair[0]?.bins ?? [];
  const max = Math.max(1, ...pair.flatMap((s) => s.bins.map((b) => b.n ?? 0)));
  const [W, H, L] = narrow ? [320, 220, 50] : [620, 260, 62];
  const B = 48, T = 28, gap = narrow ? 2 : 6;
  const bw = (W - L - 14) / Math.max(bins.length, 1);
  const y = (n: number) => T + (H - T - B) * (1 - n / max);
  const label = SPORT[sport] ?? sport;
  const edges = [...bins.map((b) => b.binLo), bins[bins.length - 1]?.binHi ?? null];
  return (
    <figure className="cal-hist" data-testid={`sharpness-${sport}`}>
      <h3>{label}</h3>
      <p className="cr-legend">{pair.map((s) => <span key={s.side}><i style={{ background: s.side === "model" ? SERIES_VAR.model : SERIES_VAR.market, borderRadius: 2 }} />{side(s.side)}</span>)}</p>
      <div className="cr-chart-wrap" role="region" aria-label={`${label} sharpness chart`} tabIndex={0}>
        <svg viewBox={`0 0 ${W} ${H}`} data-narrow={narrow || undefined} role="img" aria-label={`${label} sharpness: forecast counts per probability bin. The counts are in the table below.`}>
          <text x={4} y={14} fill="currentColor">Forecasts in each bin</text>
          <text x={(L + W - 14) / 2} y={H - 6} textAnchor="middle" fill="currentColor">Forecast probability</text>
          <line x1={L} x2={W - 14} y1={H - B} y2={H - B} stroke="var(--rule-strong)" />
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={L} x2={W - 14} y1={y(max * t)} y2={y(max * t)} stroke="var(--rule)" strokeDasharray="2 3" />
              <text x={L - 6} y={y(max * t) + 4} textAnchor="end" fill="currentColor">{Math.round(max * t).toLocaleString("en-US")}</text>
            </g>
          ))}
          {edges.map((edge, i) => (narrow && i % 2 ? null : <text key={i} x={L + i * bw} y={H - B + 17} textAnchor="middle" fill="currentColor">{pct(edge)}</text>))}
          {pair.map((s, k) => s.bins.map((b, i) => {
            const n = b.n ?? 0;
            const w = (bw - gap - 1) / 2;
            return (
              <rect key={`${s.side}-${i}`} x={L + i * bw + gap / 2 + k * (w + 1)} y={y(n)} width={w} height={H - B - y(n)} rx={narrow ? 1 : 2}
                fill={s.side === "model" ? SERIES_VAR.model : SERIES_VAR.market}>
                <title>{`${label} ${s.side}: ${n.toLocaleString("en-US")} forecasts in ${pct(b.binLo)} to ${pct(b.binHi)}`}</title>
              </rect>
            );
          }))}
        </svg>
      </div>
      <figcaption>{label}: the left bar of each pair is the model, the right bar the market. Each forecast is counted, not each game{pair[0]?.meta.nGames ? `; they come from ${pair[0].meta.nGames.toLocaleString("en-US")} games` : ""}.</figcaption>
      <Fold summary="Show as table">
        <table className="pa-table" role="table" aria-label={`${label}, forecasts in each bin`}>
          <thead><tr><th scope="col">Bin</th>{pair.map((s) => <th scope="col" key={s.side}>{side(s.side)} forecasts</th>)}</tr></thead>
          <tbody role="rowgroup">{bins.map((b, i) => (
            <tr key={i} role="row"><th scope="row" role="rowheader">{pct(b.binLo)} to {pct(b.binHi)}</th>
              {pair.map((s) => <td key={s.side} role="cell" data-label={`${side(s.side)} forecasts`}>{s.bins[i]?.n?.toLocaleString("en-US") ?? "--"}</td>)}</tr>
          ))}</tbody>
        </table>
      </Fold>
    </figure>
  );
}
