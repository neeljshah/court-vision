import type { ReactNode } from "react";
import Link from "next/link";
import { Figure } from "@/components/analytics/charts/Figure";
import regeneration from "@/public/data/audits/mlb-ingame-regeneration.json";
import { VerdictDot } from "@/components/analytics/VerdictDot";
import { formatReliability, type CrossSportComparability as ComparabilityData, type CrossSportRow } from "@/lib/analytics/crossSportComparability";

function sportLabel(sport: string): string {
  if (sport === "mlb") return "MLB";
  if (sport === "nba") return "NBA";
  if (sport === "soccer_intl") return "International soccer";
  return "Tennis";
}

const MARKET_LABELS: Record<string, string> = {
  "moneyline_ingame (murphy reliability decomposition)": "In-game win probability",
  "totals_margin (CRPS distributional, pregame+ingame)": "Run totals and margin, scored with CRPS",
  "winprob_ingame (Brier, no reliability decomposition)": "In-game win probability (Brier score only)",
  "pregame_prior + ingame_surface_gate (no market side)": "Pregame prior and in-game surface check (no market price)",
};
const marketLabel = (market: string): string => MARKET_LABELS[market] || market;
const count = (n: number | null): string => n === null ? "not published" : n.toLocaleString("en-US");
const corpus = regeneration.segmentation.per_sport;

function published(value: boolean): string {
  return value ? "Published" : "Not published";
}

function ReliabilityChart({ rows }: { rows: CrossSportRow[] }) {
  const maximum = Math.max(...rows.flatMap(row => [row.reliability_model || 0, row.reliability_market || 0]), 0.01);
  const scale = (value: number) => 180 - (value / maximum) * 132;
  // About 330 wide for two sports, so the text stays readable at phone width without scrolling.
  const width = 62 + rows.length * 134;
  return <svg className="csc-chart" viewBox={`0 0 ${width} 230`} role="img" aria-label="Comparable model and market Brier reliability components in squared-probability units; lower is better" data-testid="comparability-chart">
    <text x="4" y="16">Brier reliability (squared-probability units)</text>
    {[0, maximum / 2, maximum].map(value => <g key={value}><line className="csc-grid" x1="50" x2={width - 4} y1={scale(value)} y2={scale(value)} /><text x="44" y={scale(value) + 4} textAnchor="end">{value.toFixed(3)}</text></g>)}
    {rows.map((row, index) => {
      const start = 66 + index * 134;
      const model = row.reliability_model || 0;
      const reference = row.reliability_market || 0;
      return <g key={row.id} data-testid="comparable-chart-row"><rect x={start} y={scale(model)} width="52" height={180 - scale(model)} rx="3" fill="var(--series-1)"><title>{`${sportLabel(row.sport)} model reliability ${formatReliability(row.reliability_model)}`}</title></rect><rect x={start + 56} y={scale(reference)} width="52" height={180 - scale(reference)} rx="3" fill="var(--series-2)"><title>{`${sportLabel(row.sport)} market reliability ${formatReliability(row.reliability_market)}`}</title></rect><text className="csc-axis" x={start + 54} y="202" textAnchor="middle">{sportLabel(row.sport)}</text><text className="csc-axis" x={start + 54} y="218" textAnchor="middle">n={count(row.n)}</text></g>;
    })}
  </svg>;
}

export function CrossSportComparability({ data, children }: { data: ComparabilityData; children?: ReactNode }) {
  return <div className="csc-shell">
    <section className="csc-section" aria-labelledby="capability-heading">
      <h2 id="capability-heading">Published measurement capability</h2>
      <p>Availability is derived from the published row fields. A null value remains not published; it is never treated as zero.</p>
      <div className="csc-table-wrap" role="region" aria-label="Cross-sport capability matrix" data-scroll-region tabIndex={0}><table className="csc-table"><thead><tr><th scope="col">Sport</th><th scope="col">Model reliability score</th><th scope="col">Market reliability</th><th scope="col">Reliability decomposition</th><th scope="col">Source count</th></tr></thead><tbody>{data.capabilities.map(capability => <tr key={capability.sport}><th scope="row">{sportLabel(capability.sport)}</th><td>{published(capability.scoreAvailable)}</td><td>{published(capability.referenceAvailable)}</td><td>{published(capability.decompositionAvailable)}</td><td>{published(capability.populationAvailable)}</td></tr>)}</tbody></table></div>
    </section>
    <section className="csc-section" aria-labelledby="supported-heading">
      <h2 id="supported-heading">Supported reliability-component comparisons</h2>
      <p>These are the only rows with model and market Brier reliability components. Each component is the bin-weighted mean squared difference between forecast probability and observed outcome frequency. Values use squared-probability units; lower means less measured calibration error within these bins. The reference is the market price recorded for the same rows. In both sports the model has the higher (worse) value. Two sports are not enough to call that a general pattern. In international soccer a drawn match counts as half in the observed frequency.</p>
      <div className="csc-legend"><span><i className="csc-model" />Model reliability</span><span><i className="csc-reference" />Market reliability</span></div>
      <Figure source="public/data/showcase/kernel_transfer.json" asOf={data.generatedAt.slice(0, 10)} dateKind="snapshot" title="Comparable reliability components" subtitle={`Each n counts scored probability rows, not unique games: the rows come from ${corpus.mlb.files_kept} MLB games and ${corpus.soccer_intl.files_kept} international soccer games. No interval is published here, and the soccer sample is small.`} denominator={data.comparableRows.map(row => `${sportLabel(row.sport)}: ${row.n === null ? "count not published" : `n=${count(row.n)} scored rows`}`).join("; ")}><ReliabilityChart rows={data.comparableRows} /></Figure>
      <div className="csc-supported-list" role="group" aria-label="Comparable reliability rows">{data.comparableRows.map(row => <article key={row.id}><div><VerdictDot verdict="descriptive_only" /><strong>{sportLabel(row.sport)}</strong><span>{marketLabel(row.market)}</span></div><p>Model {formatReliability(row.reliability_model)}; market {formatReliability(row.reliability_market)}; n={count(row.n)}.</p><Link href={row.evidence.href}>View {row.evidence.title}</Link></article>)}</div>
    </section>
    {children}
    <section className="csc-section" aria-labelledby="unsupported-heading">
      <h2 id="unsupported-heading">Rows held outside the comparison</h2>
      <p>A common scale does not establish matched populations or transferability. These published rows do not have the compatible components required for this chart. CRPS is a score for a full forecast distribution, not for one probability.</p>
      <p>Source counts have different units: MLB combines scored pregame rows and in-game checkpoints; NBA counts scored checkpoints; tennis counts states. These counts can include repeated observations from a game and do not measure independent game samples.</p>
      <div className="csc-unsupported-list">{data.unsupportedRows.map(row => <article key={row.id} data-testid="unsupported-row"><div className="csc-row-head"><VerdictDot verdict="not_testable" /><h3>{sportLabel(row.sport)}: {marketLabel(row.market)}</h3></div><p><strong>Missing or incompatible measurement:</strong> {row.unavailableMeasurement}</p><p className="csc-reason">{row.comparability_reason}</p><p className="csc-row-meta">Source count n={count(row.n)}</p><Link href={row.evidence.href}>View {row.evidence.title}</Link></article>)}</div>
    </section>
  </div>;
}

export default CrossSportComparability;
