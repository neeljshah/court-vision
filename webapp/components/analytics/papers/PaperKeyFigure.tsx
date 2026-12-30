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

type R = Record<string, any>;
const n0 = (n: number) => n.toLocaleString("en-US");
const total = (rows: R[]) => rows.reduce((sum, row) => sum + row.n, 0);

// Published charts that draw other rows than the key figure does: the sample comes from the chart's own file.
const OWN_SAMPLE: Record<string, (a: R) => string> = {
  cf_pace_variance: a => `a formula, not observed games; its margin spread comes from ${n0(a.data_params.margin_n)} games`,
  comeback_atlas: a => `${a.n_buckets_unmasked} of ${a.n_buckets_total} game states with at least 30 games`,
  cross_sport_scoreboard: a => `${a.n_rows} model against market comparisons`,
  market_overreaction: a => `${n0(total(Object.values(a.buckets.mlb)))} baseball and ${n0(total(Object.values(a.buckets.soccer_intl)))} soccer price moves between rows`,
  mlb_velo_bands: a => `${n0(a.n_analyzed)} pitches`,
  pitch_sequencing: a => `${n0(a.n_transitions)} pairs of consecutive pitches`,
  reject_graveyard: a => `${n0(a.reject_row_count)} rejections among ${n0(a.full_history_row_count)} recorded tests`,
  residual_anatomy: a => `${n0(a.sports.mlb.n_records)} rows from ${a.sports.mlb.n_files} baseball games and ${n0(a.sports.soccer_intl.n_records)} rows from ${a.sports.soccer_intl.n_files} soccer games; the largest segments are drawn`,
  tennis_showcase: a => (["atp", "wta"] as const).map(t => `${n0(a.ingame_surface_context.tours[t].n_states_joined)} ${t.toUpperCase()} score states`).join(" and "),
  tennis_surface_transfer: a => {
    const count = (combo: string, field: string) => a.combos[combo][field].n_qualifying;
    const wta = count("wta_career", "clay_hard_gap") + count("wta_career", "grass_adaptability");
    return `clay against hard, ${count("atp_career", "clay_hard_gap")} ATP players by career and ${count("atp_recent_form", "clay_hard_gap")} by recent form; grass, ${count("atp_career", "grass_adaptability")} and ${count("atp_recent_form", "grass_adaptability")}${wta ? "" : "; 0 WTA players had enough matches"}`;
  },
};

/** The sample line for a paper's published chart, or undefined when no file can vouch for it. */
export function chartSample(module: string): string | undefined {
  const own = OWN_SAMPLE[module] && loadArtifact(module);
  if (own) return OWN_SAMPLE[module](own);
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
