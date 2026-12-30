import { Figure } from "@/components/analytics/charts/Figure";
import { linear } from "@/components/analytics/charts/scale";
import { formatDecompositionValue, type DecompositionRow, type DecompositionSport } from "@/lib/analytics/scoreDecomposition";

const COMPONENTS = [
  { key: "reliability", label: "Reliability", color: "var(--accent)" },
  { key: "resolution", label: "Resolution", color: "var(--signal)" },
  { key: "uncertainty", label: "Uncertainty", color: "var(--ink-3)" },
] as const;

function sportLabel(sport: string): string {
  return sport === "mlb" ? "MLB" : sport === "soccer_intl" ? "International soccer" : sport.replace(/_/g, " ");
}

function sideLabel(side: DecompositionRow["side"]): string {
  return side === "model" ? "Model" : "Market";
}

function sample(value: number | null, label = "n"): string {
  return value === null ? "n not published" : `${label}=${value.toLocaleString("en-US")}`;
}

/** Published Brier minus the rebuilt one, the sign the Brier paper uses; the loader stores the opposite. */
export function directRemainder(row: DecompositionRow): number | null {
  return row.remainder === null ? null : 0 - row.remainder;
}

function rowId(sport: string, row: DecompositionRow): string {
  return `${sport}-${row.side}`;
}

function ComponentChart({ sports }: { sports: DecompositionSport[] }) {
  const rows = sports.flatMap(item => item.rows.map(row => ({ sport: item.sport, row })));
  const values = rows.flatMap(item => COMPONENTS.map(component => item.row[component.key] ?? 0));
  const maximum = Math.max(...values, 0.01);
  const width = Math.max(620, 120 + rows.length * 150);
  const height = 316;
  const sy = linear(0, maximum, 242, 38);
  return <svg className="sd-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Murphy decomposition components by sport and population. Exact values are in the Published Brier reconstruction audit table below." data-testid="score-decomposition-chart">
    <text className="sd-axis" x="58" y="18">Component size in Brier points</text>
    {[0, maximum / 2, maximum].map(value => <g key={value}><line x1="58" x2={width - 24} y1={sy(value)} y2={sy(value)} className="sd-grid" /><text x="48" y={sy(value) + 4} textAnchor="end">{value.toFixed(3)}</text></g>)}
    {rows.map(({ sport, row }, index) => {
      const start = 76 + index * 150;
      return <g key={rowId(sport, row)}>
        {COMPONENTS.map((component, componentIndex) => {
          const value = row[component.key] ?? 0;
          const x = start + componentIndex * 32;
          return <rect key={component.key} x={x} y={sy(value)} width="24" height={242 - sy(value)} rx="2" fill={component.color}><title>{`${sportLabel(sport)} ${sideLabel(row.side)} ${component.label}: ${formatDecompositionValue(value)}`}</title></rect>;
        })}
        <text className="sd-axis" x={start + 44} y="262" textAnchor="middle">{sportLabel(sport)}</text>
        <text className="sd-axis" x={start + 44} y="278" textAnchor="middle">{sideLabel(row.side)}</text>
        <text className="sd-axis" x={start + 44} y="294" textAnchor="middle">{sample(row.n)}</text>
      </g>;
    })}
  </svg>;
}

export function ScoreDecomposition({ sports, asOf = null }: { sports: DecompositionSport[]; asOf?: string | null }) {
  if (!sports.length) return <p className="sd-empty">No published score-decomposition rows are available in this snapshot.</p>;
  return <section className="sd-shell" aria-label="Brier score decomposition">
    <div className="sd-legend">{COMPONENTS.map(component => <span key={component.key}><i style={{ background: component.color }} />{component.label}</span>)}</div>
    <Figure source="public/data/showcase/murphy_decomposition.json" asOf={asOf} title="Binned Murphy components" subtitle="Each group preserves a separate published model or market population. Resolution is shown as a component; the audit table keeps its subtraction explicit." denominator={sports.map(item => `${sportLabel(item.sport)} ${sample(item.nRows, "n rows")}`).join("; ")}>
      <ComponentChart sports={sports} />
    </Figure>
    <div className="sd-table-wrap" role="region" aria-label="Brier reconstruction audit" data-scroll-region tabIndex={0}>
      <table className="sd-table">
        <caption>Published Brier reconstruction audit</caption>
        <thead><tr>
          {["Sport", "Sport n rows", "Population", "Population n", ...COMPONENTS.map(component => component.label), "Brier", "Reconstructed Brier (derived)", "Remainder (derived)"].map(label => <th scope="col" key={label}>{label}</th>)}
        </tr></thead>
        <tbody>{sports.flatMap(item => item.rows.map(row => <tr key={rowId(item.sport, row)}>
          <td>{sportLabel(item.sport)}</td><td>{sample(item.nRows, "n rows")}</td><td>{sideLabel(row.side)}</td><td>{sample(row.n)}</td>
          {COMPONENTS.map(component => <td key={component.key}>{formatDecompositionValue(row[component.key])}</td>)}
          <td>{formatDecompositionValue(row.brier)}</td><td>{formatDecompositionValue(row.reconstructedBrier)}</td>
          <td><strong>{formatDecompositionValue(directRemainder(row))}</strong></td>
        </tr>))}</tbody>
      </table>
    </div>
    <p className="sd-note">Published Brier = reliability - resolution + uncertainty + remainder. Reconstructed Brier is the first three together. The reconstruction is computed from ten probability bins. A binned reconstruction can differ from the published Brier. For MLB the difference is under 0.002, from spread inside the bins. For international soccer it is about 0.035, mostly because drawn games are scored as 0.5 while this formula assumes every outcome is 0 or 1, so read the soccer split as approximate.</p>
    <p className="sd-source-fields">Source fields: murphy_decomposition.json -&gt; sports[sport].n_rows; model_prob and market_prob: n, brier, reliability, resolution, uncertainty, reconstructed_brier. Reconstructed Brier and signed remainder are shown as derived values; remainder = brier - reconstructed_brier.</p>
  </section>;
}

export default ScoreDecomposition;
