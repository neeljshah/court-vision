import { Receipt } from "@/components/analytics/Receipt";
import { PercentileBar } from "@/components/analytics/PercentileBar";
import { PitchCountGrid } from "./PitchCountGrid";
import { PitchMixTable } from "./PitchMixTable";
import type { ReactNode } from "react";
import type { EntityMeasurements as Measurements, MeasurementTable } from "@/lib/analytics/entityMeasurements";

type Props = { measurements: Measurements; sourceArtifact: string; asOf?: string };

function distributionShare(share: number): string {
  return `${share > 0 && share < 0.1 ? String(share) : share.toFixed(1)}%`;
}

function Distribution({ label, rows, pitchCount, pitchMix, sourceArtifact, asOf }: Measurements["distributions"][number] & Pick<Props, "sourceArtifact" | "asOf">) {
  if (pitchCount) return <PitchCountGrid label={label} rows={rows} summary={pitchCount} sourceArtifact={sourceArtifact} asOf={asOf} />;
  if (pitchMix) return <PitchMixTable label={label} rows={rows} mix={pitchMix} sourceArtifact={sourceArtifact} asOf={asOf} />;
  const total = rows.reduce((sum, row) => sum + row.share, 0) || 1;
  return <section style={{ marginTop: 22 }}>
    <h2 className="serif" style={{ fontWeight: 500, fontSize: 20, marginBottom: 9 }}>{label}</h2>
    <div role="img" aria-label={`${label} distribution`} style={{ display: "flex", height: 12, overflow: "hidden", borderRadius: 6, background: "var(--rule)" }}>
      {rows.map((row, index) => <span key={row.key} title={`${row.key}: ${distributionShare(row.share)}`} style={{ width: `${row.share / total * 100}%`, background: index % 2 ? "var(--signal)" : "var(--accent)" }} />)}
    </div>
    <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 10, fontSize: 13 }}><caption className="sr-only">{label} distribution</caption><tbody>
      {rows.map((row) => <tr key={row.key}><th scope="row" style={{ color: "var(--ink-2)", fontWeight: 400, textAlign: "left", padding: "3px 0" }}>{row.key}</th><td className="mono" style={{ textAlign: "right", padding: "3px 0" }}>{distributionShare(row.share)}</td></tr>)}
    </tbody></table>
    <Receipt sourceArtifact={sourceArtifact} asOf={asOf} verdict="descriptive_only" label={`${label} distribution`} />
  </section>;
}

function MeasurementTable({ table, sourceArtifact, asOf }: { table: MeasurementTable } & Pick<Props, "sourceArtifact" | "asOf">) {
  const isVelocity = table.key === "velo_percentiles_by_type";
  const headings = isVelocity ? ["Type", "N", "P10 mph", "P50 mph", "P90 mph"] : ["Time bucket", "N", "Observed outcome mean"];
  return <section style={{ marginTop: 22 }}>
    <h2 className="serif" style={{ fontWeight: 500, fontSize: 20, marginBottom: 9 }}>{table.label}</h2>
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
      <caption className="sr-only">{table.label}</caption>
      <thead><tr>{headings.map((heading) => <th key={heading} scope="col" style={{ color: "var(--ink-3)", fontSize: 11, textAlign: heading === "Type" || heading === "Time bucket" ? "left" : "right", padding: "5px 0", borderBottom: "1px solid var(--rule)" }}>{heading}</th>)}</tr></thead>
      <tbody>{isVelocity ? table.rows.map((row) => <tr key={row.type}><th scope="row" style={{ color: "var(--ink-2)", fontWeight: 400, textAlign: "left", padding: "4px 0" }}>{row.type}</th><td className="mono" style={{ textAlign: "right" }}>{row.n}</td><td className="mono" style={{ textAlign: "right" }}>{row.p10.toFixed(1)}</td><td className="mono" style={{ textAlign: "right" }}>{row.p50.toFixed(1)}</td><td className="mono" style={{ textAlign: "right" }}>{row.p90.toFixed(1)}</td></tr>) : table.rows.map((row) => <tr key={row.bucket}><th scope="row" style={{ color: "var(--ink-2)", fontWeight: 400, textAlign: "left", padding: "4px 0" }}>{row.bucket}</th><td className="mono" style={{ textAlign: "right" }}>{row.n}</td><td className="mono" style={{ textAlign: "right" }}>{row.meanY.toFixed(4)}</td></tr>)}</tbody>
    </table>
    <Receipt sourceArtifact={sourceArtifact} asOf={asOf} verdict="descriptive_only" label={`${table.label} table`} />
  </section>;
}

function PercentileCounts({ scalars }: Pick<Measurements, "scalars">) {
  const rows = scalars.flatMap(({ key, label, value, counts }) => counts ? [{ key, label, value, ...counts }] : []);
  if (!rows.length) return null;
  return (
    <details style={{ marginTop: 8, fontSize: 13, lineHeight: 1.5, borderBottom: "1px solid var(--rule)" }}>
      <summary style={{ cursor: "pointer", fontWeight: 600, padding: "12px 0" }}>Counts behind the percentile ranks</summary>
      <p style={{ margin: "0 0 10px", color: "var(--ink-2)" }}>
        Each row compares profiles before display rounding. Same includes this profile. Missing values are excluded.
      </p>
      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12, textAlign: "right" }}>
        <caption className="sr-only">Profiles by published value</caption>
        <thead><tr>
          <th scope="col" style={{ textAlign: "left" }}>Measurement</th>
          <th scope="col">Lower</th>
          <th scope="col" style={{ padding: "4px 8px" }}>Same</th>
          <th scope="col">Higher</th>
        </tr></thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.key} style={{ borderTop: "1px solid var(--rule)" }}>
              <th scope="row" style={{ textAlign: "left", fontWeight: 400, padding: "8px 8px 8px 0", overflowWrap: "anywhere" }}>
                {row.label} ({row.value})
              </th>
              <td className="mono">{row.lower}</td>
              <td className="mono" style={{ padding: "0 8px", background: "var(--paper-tint)", fontWeight: 600 }}>{row.same}</td>
              <td className="mono">{row.higher}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function EntityMeasurements({ measurements, sourceArtifact, asOf }: Props) {
  const { scalars, distributions, tables, unavailable, notApplicable, cohort } = measurements;
  const expected = scalars.length + distributions.length + tables.length + unavailable.length;
  return <section aria-label="Measurements">
    <dl style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 1, background: "var(--rule)", border: "1px solid var(--rule)", borderRadius: 12 }}>
      {scalars.map((item) => <div key={item.key} style={{ background: "var(--paper-raised)", padding: "14px 16px" }}>
        <dt style={{ fontSize: 11, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 600 }}>{item.label}</dt>
        <dd className="mono" style={{ margin: "7px 0", fontSize: "1.05rem", color: "var(--ink)" }}>
          {item.value}
          {item.note && <div style={{ fontFamily: "var(--font-sans)", fontSize: 12, lineHeight: 1.5, color: "var(--ink-2)", marginTop: 5 }}>{item.note}</div>}
          {typeof item.percentile === "number" ? (
            <PercentileBar pct={item.percentile} nRanked={item.nRanked} published={item.publishedRank} />
          ) : item.percentileUnavailable ? (
            <div style={{ fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--ink-3)", marginTop: 3 }}>No within-cohort percentile published.</div>
          ) : null}
        </dd>
      </div>)}
    </dl>
    {/* One receipt for the whole grid: every scalar cites the same artifact and as-of. */}
    {scalars.length ? <div style={{ marginTop: 6, fontSize: 13 }}><Receipt sourceArtifact={sourceArtifact} asOf={asOf} verdict="descriptive_only" label="measurements" /></div> : null}
    <PercentileCounts scalars={scalars} />
    {distributions.map(({ key, ...distribution }) => <Distribution key={key} {...distribution} sourceArtifact={sourceArtifact} asOf={asOf} />)}
    {tables.map((table) => <MeasurementTable key={table.key} table={table} sourceArtifact={sourceArtifact} asOf={asOf} />)}
    {unavailable.length ? <p style={{ margin: "16px 0 0", fontSize: 13, color: "var(--ink-3)", lineHeight: 1.5 }}>
      {unavailable.length} of {expected} expected measurements not published: {unavailable.map((item) => <span key={item.key} title={item.floor ? `Floor: ${item.floor}` : undefined}>{item.label}</span>).reduce<ReactNode[]>((out, item, index) => index ? [...out, ", ", item] : [item], [])}.
    </p> : null}
    {notApplicable.length ? <p style={{ margin: "10px 0 0", fontSize: 13, color: "var(--ink-3)", lineHeight: 1.5 }}>
      {notApplicable.map((item) => item.label).join(", ")} not applicable to {cohort}.
    </p> : null}
  </section>;
}

export default EntityMeasurements;
