import Link from "next/link";
import { formatMetric, formatPercentile, type ComparisonEntity } from "@/lib/analytics/comparisonData";
import { tennisSurfaceComparison, type TennisSurface, type TennisSurfaceRow } from "@/lib/analytics/tennisSurfaceComparison";

const SURFACES: Array<{ key: TennisSurface; label: string }> = [
  { key: "hard", label: "Hard" }, { key: "clay", label: "Clay" }, { key: "grass", label: "Grass" },
];

type Props = {
  a: ComparisonEntity;
  b: ComparisonEntity;
  surface: TennisSurface;
  onSurfaceChange: (surface: TennisSurface) => void;
  sourceHref: string;
  nRankedByMetric?: Record<string, number>;
};

function Value({ value, percentile, field, unit, nRanked }: { value: number | null; percentile: number | null; field: string; unit: "percent" | "pp"; nRanked?: number }) {
  if (value === null || !Number.isFinite(value)) return <span className="tennis-surface-unavailable">Not reported</span>;
  const displayField = unit === "pp" ? "clay_minus_hard_career" : field;
  const ranked = typeof percentile === "number" && Number.isFinite(percentile) && percentile >= 0 && percentile <= 100 && typeof nRanked === "number" && Number.isInteger(nRanked) && nRanked > 0;
  return <><strong>{formatMetric(value, displayField)}</strong><small>{ranked ? formatPercentile(percentile) : "Not ranked"}</small>{ranked ? <small className="tennis-surface-rank-context">Ranked among {nRanked} profiles</small> : null}</>;
}

function RecordedRow({ row }: { row: TennisSurfaceRow }) {
  return <div className="tennis-surface-row" role="row">
    <span role="rowheader"><b>{row.label}</b><small>{row.window === "career" ? "Pooled" : "Recent"}</small></span>
    <span role="cell"><Value {...row.a} field={row.key} unit={row.unit} nRanked={row.nRanked} /></span>
    <span role="cell"><Value {...row.b} field={row.key} unit={row.unit} nRanked={row.nRanked} /></span>
  </div>;
}

function Difference({ value }: { value: number | null }) {
  if (value === null) return <span className="tennis-surface-unavailable">Unavailable</span>;
  const points = Number((value * 100).toFixed(2));
  return <strong>{points > 0 ? "+" : ""}{points.toFixed(2)} pp</strong>;
}

function surfaceEligibility(surface: TennisSurface): string {
  if (surface === "hard") return "Hard win rate needs 30 or more hard-court matches per window.";
  if (surface === "clay") return "Each window requires at least 30 clay matches for the win rate and 25 on each surface for clay minus hard.";
  return "Each window requires at least 30 grass matches for the win rate and 15 for grass minus overall.";
}

function shortDate(value: string): string {
  const iso = value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (iso) return iso;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function TennisSurfaceComparison({ a, b, surface, onSurfaceChange, sourceHref, nRankedByMetric }: Props) {
  const comparison = tennisSurfaceComparison(a, b, surface, nRankedByMetric);
  const { recentMinusPooled, comparability } = comparison;
  const availableRows = comparison.rows.filter((row) => row.a.value !== null || row.b.value !== null);
  const aDate = comparison.entities.a.asOf;
  const bDate = comparison.entities.b.asOf;

  return <section className="tennis-surface-comparison" aria-labelledby="tennis-surface-title">
    <div className="tennis-surface-heading">
      <div><span className="compare-section-label">Tennis context</span><h2 id="tennis-surface-title">Recorded surface history</h2></div>
      <div className="tennis-surface-tabs" role="group" aria-label="Choose a tennis surface">
        {SURFACES.map((item) => <button key={item.key} type="button" aria-pressed={surface === item.key} className={surface === item.key ? "is-active" : ""} onClick={() => onSurfaceChange(item.key)}>{item.label}</button>)}
      </div>
    </div>
    <p className="tennis-surface-intro">The recent window covers {comparability.windows.recent}. Those matches also count toward the {comparability.windows.career} record.
      {" "}Differences compare each player's own win rates in percentage points (pp).</p>
    {availableRows.length ? <div className="tennis-surface-grid" role="table" aria-label={`${comparison.surfaceLabel} recorded surface history`}>
      <div className="tennis-surface-row tennis-surface-labels" role="row">
        <span role="columnheader">Recorded measure</span>
        <span role="columnheader">{a.name}</span>
        <span role="columnheader">{b.name}</span>
      </div>
      {comparison.rows.filter(row => row.kind === "surface_rate").map(row => <RecordedRow key={row.key} row={row} />)}
      {recentMinusPooled.a !== null || recentMinusPooled.b !== null ? <div className="tennis-surface-row tennis-surface-difference" role="row">
        <span role="rowheader"><b>Recent minus pooled</b><small>{comparison.surfaceLabel} win rate</small></span>
        <span role="cell"><Difference value={recentMinusPooled.a} /></span>
        <span role="cell"><Difference value={recentMinusPooled.b} /></span>
      </div> : null}
      {comparison.rows.filter(row => row.kind === "within_player_delta").map(row => <RecordedRow key={row.key} row={row} />)}
    </div> : <p className="compare-empty">No published {comparison.surfaceLabel.toLowerCase()} measurements are available for either selected profile.</p>}
    <div className="tennis-surface-meta">
      <p>{surfaceEligibility(surface)} Recent minus pooled requires both qualifying rates.</p>
      <p>{comparability.note}</p>
      <p>{aDate && bDate && aDate === bDate ? <>Latest atlas calculation on <time title={aDate}>{shortDate(aDate)}</time>.</> : <>
        {aDate ? <span title={aDate}>Latest atlas calculation for {a.name} on {shortDate(aDate)}.</span> : `${a.name} computation date unavailable.`}
        {" "}{bDate ? <span title={bDate}>Latest atlas calculation for {b.name} on {shortDate(bDate)}.</span> : `${b.name} computation date unavailable.`}</>}</p>
      <p><Link href={`/analytics/research/tennis-${surface}-recent-career-shift/`} prefetch={false}>Explore {comparison.surfaceLabel.toLowerCase()}-court win rates</Link>
        {" / "}<a href={sourceHref} target="_blank" rel="noreferrer">Raw tennis manifest</a></p>
    </div>
  </section>;
}
