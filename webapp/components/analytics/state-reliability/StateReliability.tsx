"use client";

import { useState } from "react";
import { stateReliabilityMetricValue, stateReliabilityRow, type StateReliabilityMetric, type StateReliabilitySource, type StateReliabilitySport } from "@/lib/analytics/stateReliability";
import { bandName, phaseLabel } from "@/components/charts/answerMath";
import { Fold } from "@/components/charts/PageDepth";
import { StateReliabilityRows } from "./StateReliabilityRows";

const sources: Array<{ id: StateReliabilitySource; label: string }> = [{ id: "model", label: "Model source" }, { id: "market", label: "Market source" }];
const metrics: Array<{ id: StateReliabilityMetric; label: string }> = [
  { id: "signed-gap", label: "Signed gap (pp)" },
  { id: "absolute-gap", label: "Absolute gap (pp)" },
  { id: "support", label: "Support (n)" },
];

function sportLabel(sport: string): string {
  return sport === "mlb" ? "MLB" : sport === "soccer_intl" ? "International soccer" : sport.replace(/_/g, " ");
}

function number(value: number | undefined): string {
  return value === undefined ? "not published" : value.toLocaleString("en-US");
}

function metricValue(sport: StateReliabilitySport, timeBucket: string, probabilityBucket: string, source: StateReliabilitySource, metric: StateReliabilityMetric): string {
  const row = stateReliabilityRow(sport, timeBucket, probabilityBucket, source);
  if (!row) return "not published";
  const value = stateReliabilityMetricValue(row, metric);
  return metric === "support" ? number(value) : value.toFixed(2);
}

function cellTone(row: ReturnType<typeof stateReliabilityRow>, metric: StateReliabilityMetric, sport: StateReliabilitySport): string {
  if (!row) return "sr-cell-missing";
  if (metric === "signed-gap") {
    const gap = stateReliabilityMetricValue(row, metric);
    return gap === 0 ? "sr-cell-neutral" : gap > 0 ? "sr-cell-gap-positive" : "sr-cell-gap-negative";
  }
  if (metric !== "support") return "sr-cell-neutral";
  const largestSupport = Math.max(...sport.rows.map(item => item.n));
  if (row.n >= largestSupport * .67) return "sr-cell-support-high";
  if (row.n >= largestSupport * .34) return "sr-cell-support-mid";
  return "sr-cell-support-low";
}

function SourceGrid({ sport, source, metric }: { sport: StateReliabilitySport; source: StateReliabilitySource; metric: StateReliabilityMetric }) {
  const label = sources.find(item => item.id === source)?.label || source;
  return <section className="sr-grid-panel" aria-label={`${label} state grid`}>
    <h2>{label}</h2>
    <div className="sr-grid-wrap" role="region" aria-label={`${label} state grid, all cells`} tabIndex={0} data-scroll-region data-fits>
      <table className="sr-grid-table">
        <caption>{label} by phase of the game and forecast probability for {sportLabel(sport.sport)}{metric === "support" ? "" : "; gaps in percentage points, n is the number of forecasts"}</caption>
        <thead><tr><th scope="col">Phase</th>{sport.probabilityBuckets.map(bucket => <th scope="col" key={bucket}><span title={bucket}>{bandName(bucket)}</span></th>)}</tr></thead>
        <tbody>{sport.timeBuckets.map(timeBucket => <tr key={timeBucket}><th scope="row"><span title={timeBucket}>{phaseLabel(timeBucket)}</span></th>{sport.probabilityBuckets.map(probabilityBucket => {
          const row = stateReliabilityRow(sport, timeBucket, probabilityBucket, source);
          return <td key={probabilityBucket} className={cellTone(row, metric, sport)} data-testid={`${source}-${timeBucket}-${probabilityBucket}`}>
            <strong>{metricValue(sport, timeBucket, probabilityBucket, source, metric)}{row && metric !== "support" ? <span className="sr-unit"> pp</span> : null}</strong>
            {row && metric !== "support" ? <span className="sr-cell-support">n {number(row.n)}</span> : null}
          </td>;
        })}</tr>)}</tbody>
      </table>
    </div>
  </section>;
}

export function StateReliability({ sports }: { sports: StateReliabilitySport[] }) {
  const [sportId, setSportId] = useState(sports[0]?.sport || "");
  const [metric, setMetric] = useState<StateReliabilityMetric>("signed-gap");
  const selected = sports.find(sport => sport.sport === sportId) || sports[0];

  if (!selected) return <p className="sr-empty">No published state-conditioned calibration rows are available in this snapshot.</p>;

  const metricLabel = metrics.find(item => item.id === metric)?.label || metric;
  return <section className="sr-shell" aria-label="State reliability inspector">
    <div className="sr-controls">
      <label>Sport<select aria-label="State reliability sport" value={selected.sport} onChange={event => setSportId(event.target.value)}>{sports.map(sport => <option key={sport.sport} value={sport.sport}>{sportLabel(sport.sport)}</option>)}</select></label>
      <div className="sr-toggle" role="group" aria-label="State reliability metric">{metrics.map(item => <button key={item.id} type="button" aria-pressed={metric === item.id} onClick={() => setMetric(item.id)}>{item.label}</button>)}</div>
    </div>
    <p className="sr-scope"><strong>{sportLabel(selected.sport)}</strong>: {number(selected.nForecastObservations - selected.nSkippedNoStateField)} forecast observations across {number(selected.nCells)} cells; {number(selected.nSkippedNoStateField)} more were skipped without a state field.</p>
    <p className="sr-pairing">Matching time and probability labels do not establish paired membership. Model and market support are shown in aligned source grids; their populations can differ.</p>
    <p className="sr-metric" aria-live="polite">Showing <strong>{metricLabel}</strong> for {sportLabel(selected.sport)}. Signed gap is observed frequency minus mean forecast; absolute gap is its size, as published.</p>
    <div className="sr-legend" role="group" aria-label="Grid scales">{metric === "signed-gap" ? <><span className="sr-cell-gap-negative">Forecast too high</span><span className="sr-cell-gap-positive">Forecast too low</span></>
      : metric === "support" ? <>{([["low", "under 34%"], ["mid", "34% to 67%"], ["high", "67% or more"]] as const).map(([step, text]) => <span key={step} className={`sr-cell-support-${step}`}>{text} of the largest count</span>)}</> : <span>No shading: read the figures</span>}<span className="sr-legend-missing">not published</span></div>
    <div className="sr-grid-layout">{sources.map(source => <SourceGrid key={source.id} sport={selected} source={source.id} metric={metric} />)}</div>
    <Fold summary={`Every published row for ${sportLabel(selected.sport)}, with filters and a CSV download`}>
      <StateReliabilityRows key={selected.sport} sport={selected} label={sportLabel(selected.sport)} />
    </Fold>
    <p className="sr-source-fields">Source fields: state_conditioned_calibration.json -&gt; sports[sport].n_records, n_skipped_no_state_field, and buckets[] -&gt; time_bucket, prob_bucket, source, n, mean_p, mean_y, calibration_error.</p>
  </section>;
}

export default StateReliability;
