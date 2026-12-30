// PaperKeyFigure.tsx -- the one chart a paper opens with: labelled bars from zero, every value read
// from the paper's own data file at build time. The printed label and value of each bar are the text
// alternative; the drawn bars are hidden from screen readers. Server component, no client JS.
import { loadArtifact } from "@/lib/showcase.server";
import { artifactDate, artifactUrl, describeDate } from "@/lib/analytics/artifactProvenance";
import { FORECAST_FIGURES } from "./keyFiguresForecast";
import { GAME_FIGURES } from "./keyFiguresGame";
import type { KeyFigureSpec, KeyFormat, KeyRow } from "./keyFigureTypes";

export const PAPER_KEY_FIGURES: Record<string, KeyFigureSpec> = { ...FORECAST_FIGURES, ...GAME_FIGURES };

export type KeyFigure = { spec: KeyFigureSpec; rows: KeyRow[]; sample: string };

/** The figure with its values filled in, or null when the paper has none or a file is not staged. */
export function keyFigure(slug: string): KeyFigure | null {
  const spec = PAPER_KEY_FIGURES[slug];
  if (!spec) return null;
  const files = spec.files.map(id => loadArtifact(id));
  if (files.some(file => !file)) return null;
  return { spec, rows: spec.rows(...files), sample: spec.sample(...files) };
}

// Modules whose published chart covers the same sample as the key figure built from the same file.
const SAME_SAMPLE = new Set(["blowout_dynamics", "residual_autocorrelation", "calibration_over_time", "calibration_stability", "home_away_anatomy", "league_parity_index", "on_off_showcase", "fwd_claim_scoreboard", "ctx_team_states", "nba_form_curves"]);

/** The sample line for a paper's published chart, or undefined when this file cannot vouch for it. */
export function chartSample(module: string): string | undefined {
  if (!SAME_SAMPLE.has(module)) return undefined;
  const slug = Object.keys(PAPER_KEY_FIGURES).find(key => PAPER_KEY_FIGURES[key].files[0] === module);
  return slug ? keyFigure(slug)?.sample : undefined;
}

export function formatKeyValue(value: number, format: KeyFormat, largest: number): string {
  if (format === "count") return value.toLocaleString("en-US");
  if (format === "percent") return `${(value * 100).toFixed(1)}%`;
  if (format === "points") return value.toFixed(1);
  if (format === "score") return value.toFixed(4);
  return `${value > 0 ? "+" : ""}${value.toFixed(largest < 1 ? 3 : 2)}`;
}

export function PaperKeyFigure({ slug }: { slug: string }) {
  const figure = keyFigure(slug);
  if (!figure) return null;
  const { spec, rows, sample } = figure;
  const ends = rows.flatMap(row => [row.value, ...(row.ci ?? [])]);
  const lo = Math.min(0, ...ends), hi = Math.max(0, ...ends);
  const at = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
  const largest = Math.max(Math.abs(lo), Math.abs(hi));
  const show = (v: number) => formatKeyValue(v, spec.format, largest);
  return (
    <figure className="paper-key" aria-labelledby="paper-key-title" data-testid="paper-key-figure">
      <p className="overline">Key figure</p>
      <p id="paper-key-title" className="paper-key-title">{spec.title}</p>
      <p className="paper-key-unit">Bars show {spec.unit}. The scale starts at zero.</p>
      <ul className="paper-key-rows">
        {rows.map(row => (
          <li key={row.label}>
            <span className="paper-key-label">{row.label}{row.n ? <small> {row.n}</small> : null}</span>
            <span className="paper-key-track" aria-hidden="true">
              <i className="paper-key-bar" data-side={row.side} style={{ left: `${at(Math.min(0, row.value))}%`, width: `${Math.abs(at(row.value) - at(0))}%` }} />
              {row.ci ? <i className="paper-key-ci" style={{ left: `${at(row.ci[0])}%`, width: `${at(row.ci[1]) - at(row.ci[0])}%` }} /> : null}
              {lo < 0 ? <i className="paper-key-zero" style={{ left: `${at(0)}%` }} /> : null}
            </span>
            <span className="paper-key-value">{row.text ?? show(row.value)}{row.ci ? <small> {show(row.ci[0])} to {show(row.ci[1])}</small> : null}</span>
          </li>
        ))}
      </ul>
      <figcaption>
        <p><strong>Sample.</strong> {sample}.</p>
        <p><strong>Limit.</strong> {spec.limit}</p>
        <p className="paper-key-source">
          {spec.files.map((id, index) => {
            const { asOf, dateKind } = artifactDate(loadArtifact(id) ?? {}, null);
            const href = artifactUrl(`${id}.json`);
            return <span key={id}>{index ? "; " : "Data: "}{href ? <a href={href} download>{id}.json</a> : `${id}.json`}, {describeDate(asOf, dateKind).toLowerCase().replace(/\.$/, "")}</span>;
          })}
        </p>
      </figcaption>
    </figure>
  );
}
