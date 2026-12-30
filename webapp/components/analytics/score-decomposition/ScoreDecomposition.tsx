import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { artifactUrl, describeDate } from "@/lib/analytics/artifactProvenance";
import { formatDecompositionValue, type DecompositionRow, type DecompositionSport } from "@/lib/analytics/scoreDecomposition";

const SOURCE = "public/data/showcase/murphy_decomposition.json";
const COMPONENTS = [
  { key: "reliability", label: "Reliability", note: "distance from what happened" },
  { key: "resolution", label: "Resolution", note: "telling outcomes apart" },
  { key: "uncertainty", label: "Uncertainty", note: "same for both" },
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

/** One row per part, model and market on the page's shared scale and colours; a missing part draws no mark. */
function ComponentChart({ sports, asOf }: { sports: DecompositionSport[]; asOf: string | null }) {
  const rows = sports.flatMap(item => COMPONENTS.map((component): ChartRow => ({
    key: `${item.sport}-${component.key}`, group: `${sportLabel(item.sport)}, ${item.nRows === null ? "number of forecasts not published" : `${item.nRows.toLocaleString("en-US")} forecasts`}`, label: component.label, sub: component.note,
    points: item.rows.flatMap(row => row[component.key] === null ? [] : [{ name: sideLabel(row.side), value: row[component.key]!, tone: row.side }]),
  })).filter(row => row.points.length));
  if (!rows.length) return null;
  const value = (key: string, side: string) => rows.find(row => row.key === key)?.points.find(point => point.name === side)?.value;
  const lower = sports.every(item => (value(`${item.sport}-resolution`, "Model") ?? 1) < (value(`${item.sport}-resolution`, "Market") ?? 0));
  const further = sports.every(item => (value(`${item.sport}-reliability`, "Model") ?? 0) > (value(`${item.sport}-reliability`, "Market") ?? 1));
  return <div role="group" aria-label="Murphy decomposition components by sport and population. Exact values are in the Published Brier reconstruction audit table below." data-testid="score-decomposition-chart">
    <RowChart id="score-parts" rows={rows} axisLabel="Size of the part (Brier points)"
      title={lower && further ? "In every sport shown the model is behind the market on both reliability and resolution" : "The three parts of each score"}
      caption={<>Reliability: lower is better. Resolution: higher is better, because it is subtracted. Uncertainty depends only on the outcomes, so it is the same for both. No interval is published for the parts. <span>{sports.map(item => `${sportLabel(item.sport)} ${sample(item.nRows, "n rows")}`).join("; ")}</span>. <a href={artifactUrl(SOURCE) ?? undefined} download>murphy_decomposition.json</a>, <span>{describeDate(asOf, "source")}</span></>} />
  </div>;
}

export function ScoreDecomposition({ sports, asOf = null }: { sports: DecompositionSport[]; asOf?: string | null }) {
  if (!sports.length) return <p className="sd-empty">No published score-decomposition rows are available in this snapshot.</p>;
  return <section className="sd-shell" aria-label="Brier score decomposition">
    <ComponentChart sports={sports} asOf={asOf} />
    <div className="sd-table-wrap" role="region" aria-label="Brier reconstruction audit" data-scroll-region tabIndex={0}>
      <table className="sd-table pa-stack" role="table">
        <caption>Published Brier reconstruction audit</caption>
        <thead><tr>
          {["Sport", "Population", "Forecasts", ...COMPONENTS.map(component => component.label), "Brier", "Reconstructed Brier (derived)", "Remainder (derived)"].map(label => <th scope="col" key={label}>{label}</th>)}
        </tr></thead>
        <tbody role="rowgroup">{sports.flatMap(item => item.rows.map(row => <tr key={rowId(item.sport, row)} role="row">
          <td role="cell">{sportLabel(item.sport)}</td><td role="cell" data-label="Population">{sideLabel(row.side)}</td><td role="cell" data-label="Forecasts">{sample(row.n)}</td>
          {COMPONENTS.map(component => <td key={component.key} role="cell" data-label={component.label}>{formatDecompositionValue(row[component.key])}</td>)}
          <td role="cell" data-label="Brier">{formatDecompositionValue(row.brier)}</td><td role="cell" data-label="Rebuilt from the parts">{formatDecompositionValue(row.reconstructedBrier)}</td>
          <td role="cell" data-label="Remainder"><strong>{formatDecompositionValue(directRemainder(row))}</strong></td>
        </tr>))}</tbody>
      </table>
    </div>
    <p className="sd-note">Published Brier = reliability - resolution + uncertainty + remainder. Reconstructed Brier is the first three together. The reconstruction is computed from ten probability bins. A binned reconstruction can differ from the published Brier. For MLB the difference is under 0.002, from spread inside the bins. For international soccer it is about 0.035, mostly because drawn games are scored as 0.5 while this formula assumes every outcome is 0 or 1, so read the soccer split as approximate.</p>
    <p className="sd-source-fields">Source fields: murphy_decomposition.json -&gt; sports[sport].n_rows; model_prob and market_prob: n, brier, reliability, resolution, uncertainty, reconstructed_brier. Reconstructed Brier and signed remainder are shown as derived values; remainder = brier - reconstructed_brier.</p>
  </section>;
}

export default ScoreDecomposition;
