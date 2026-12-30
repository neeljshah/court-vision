// claimCharts.server.ts -- one chart for each claim page whose public result file holds something
// to compare. Labels are written here; every value is read from the named file at build time and a
// missing field THROWS. A slug without a chart returns null. Server-only (node:fs).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { COMPARISON_FIGURES, FIGURES_SOURCE } from "@/lib/figures";
import type { BarChart, BarRow } from "./BarRows";

const OUT = "scripts/platformkit/analytics_showcase/out";
export type ClaimChart = BarChart & { file: string };

const n = (v: number) => v.toLocaleString("en-US");
const pct = (v: number, d = 1) => `${(100 * v).toFixed(d)}%`;
const b4 = (v: number) => v.toFixed(4);

function need(v: unknown, what: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`claimCharts: ${what} is not a number`);
  return v;
}
/** My model above the market, on one row. */
const pair = (label: string, note: string | undefined, model: unknown, market: unknown, marketName = "market"): BarRow => {
  const [a, b] = [need(model, `${label} model`), need(market, `${label} ${marketName}`)];
  return { label, note, bars: [{ series: "model", name: "model", value: a, text: b4(a) }, { series: "market", name: marketName, value: b, text: b4(b) }] };
};
const bar = (label: string, value: unknown, text: (v: number) => string, note?: string): BarRow => {
  const v = need(value, label);
  return { label, note, bars: [{ value: v, text: text(v) }] };
};

const BRIER = "Brier score: the average squared miss of a probability; lower is better";
type Build = { file: string; build: (d: any) => BarChart };

const CHARTS: Record<string, Build> = {
  "calibration-decomposition": {
    file: `${OUT}/murphy_decomposition.json`,
    build: (d) => {
      const { mlb, soccer_intl: soc } = d.sports;
      const rows = (sport: string, s: any) => [
        pair(`${sport}: calibration error`, "lower is better", s.model_prob.reliability, s.market_prob.reliability),
        pair(`${sport}: information in the forecast`, "higher is better", s.model_prob.resolution, s.market_prob.resolution),
      ];
      return {
        title: "In MLB games the larger gap is in information; in international soccer it is in calibration",
        unit: "Parts of the Brier score, in Brier points",
        rows: [...rows("MLB", mlb), ...rows("Soccer", soc)],
        caption: `${n(mlb.n_rows)} moments in MLB games and ${n(soc.n_rows)} in international soccer matches. My soccer forecast is far worse than the market there: Brier score ${b4(soc.model_prob.brier)} against ${b4(soc.market_prob.brier)}. Calibration error is how far the stated chances are from what happened; information is how well the forecast tells games apart. Moments of one game are not independent.`,
      };
    },
  },
  "ingame-conditioning": {
    file: "scripts/platformkit/benchmarks/crps_market/last_run_ingame_nba_winprob_ALLGAMES_v3.json",
    build: (d) => {
      const at: Array<[string, string]> = [["end_q1", "After the first quarter"], ["halftime", "Half time"], ["end_q3", "After the third quarter"], ["q4_under5", "Last five minutes"]];
      const q1 = d.checkpoints.end_q1;
      return {
        title: "Both forecasts improve as the game goes on; the market is ahead after the first quarter, a provisional result",
        unit: BRIER,
        rows: at.map(([k, label]) => {
          const c = d.checkpoints[k];
          const [lo, hi] = c.paired_delta_95ci as [number, number];
          return pair(label, lo <= 0 && hi >= 0 ? "cannot tell them apart" : `${hi < 0 ? "market" : "my model"} ahead${c.provisional ? ", provisional" : ""}`, c.model_brier_mean, c.market_brier_mean);
        }),
        caption: `${n(d.n_games_considered)} NBA games. "Cannot tell them apart" means the 95% interval of the difference includes zero. After the first quarter it runs from ${b4(q1.paired_delta_95ci[0])} to ${b4(q1.paired_delta_95ci[1])}, so it only just leaves zero out. One set of games, not repeated on a second one.`,
      };
    },
  },
  "market-disagreement": {
    file: `${OUT}/market_disagreement_profile.json`,
    build: (d) => {
      type Bucket = { bucket: string; n: number; model_closer_rate: number; model_brier: number; market_brier: number };
      const [rows, soccer] = [d.sports.mlb, d.sports.soccer_intl] as Bucket[][];
      const widest = soccer[soccer.length - 1];
      const points = (s: string) => `${Math.round(100 * Number(s))}`;
      const name = (b: string) => b.startsWith("<") ? `Under ${points(b.slice(1))} points apart`
        : b.startsWith(">=") ? `${points(b.slice(2))} points or more apart`
        : `${b.split("-").map(points).join(" to ")} points apart`;
      return {
        title: "In MLB games, the further my model is from the price, the less often it is the closer one",
        unit: "Share of moments in which my model was closer to the result than the market; half would be even",
        max: 1,
        rows: rows.map((r) => bar(name(r.bucket), r.model_closer_rate, (v) => pct(v), `${n(r.n)} moments`)),
        caption: `MLB games. Points are percentage points of win probability. Moments of one game are not independent, so the real sample is much smaller. International soccer (${n(soccer.reduce((t, r) => t + r.n, 0))} moments) does not show the same steady fall: from the closest group to the widest, the shares are ${soccer.map((r) => pct(r.model_closer_rate)).join(", ")}. In its widest group my model is far worse than the market, with a Brier score of ${widest.model_brier.toFixed(3)} against ${widest.market_brier.toFixed(3)}.`,
      };
    },
  },
  "answer-engine": {
    file: `${OUT}/qa_coverage_stats.json`,
    build: (d) => {
      const s = d.coverage_stress;
      const names: Array<[string, string]> = [["ok", "Gave an answer"], ["no_data", "Said it has no data"], ["ambiguous", "Found more than one match"], ["refused", "Refused the question"], ["not_supported", "Said it does not cover this"]];
      return {
        title: "Most test questions end without an answer, and the engine says why",
        unit: "Number of test questions",
        rows: names.map(([k, label]) => bar(label, s.status_totals_all_rows[k], n)),
        caption: `${n(s.n_rows)} test questions. ${n(s.n_expects_answer_true)} of them should have an answer; for the others, not answering is right.`,
      };
    },
  },
  "cross-corpus-replication": {
    file: `${OUT}/tennis_showcase.json`,
    build: (d) => {
      const { directions: dir, coverage } = d.pregame_prior_cross_corpus;
      const row = (label: string, k: string): BarRow => ({ label, note: `${n(need(dir[k].n_test_states, k))} match states`, bars: [
        { series: "light", name: "score only", value: need(dir[k].brier_base, k), text: b4(dir[k].brier_base) },
        { name: "with rating", value: need(dir[k].brier_prior, k), text: b4(dir[k].brier_prior) }] });
      return {
        title: "Adding the pregame rating lowers the error on both tours",
        unit: BRIER,
        // The file's two keys are swapped by its generator (tennis_showcase.py reads atp_train_wta_test from
        // b_to_a, but corpus a is the men's tour): the larger test set is the men's. Labelled by the data here.
        rows: [row("Built on the women's tour, tested on the men's", "atp_train_wta_test"), row("Built on the men's tour, tested on the women's", "wta_train_atp_test")],
        caption: `Tennis matches. Each version was fitted on one tour and scored on the other. Both bars are my own model; the market is not in this comparison. The document below and its result file name the two directions the wrong way round. The labels here are the right ones: the men's tour has ${n(coverage.a_states)} match states and the women's ${n(coverage.b_states)}.`,
      };
    },
  },
  "devig-stack": {
    file: FIGURES_SOURCE,
    build: () => {
      const f = COMPARISON_FIGURES;
      return {
        title: "My model scores a little worse than the closing price, whichever method is used",
        unit: BRIER,
        rows: [pair("Shin method", `${n(f.nba_ml_pregame_vs_close_shin.n)} games`, f.nba_ml_pregame_vs_close_shin.model, f.nba_ml_pregame_vs_close_shin.close, "close"),
          pair("Proportional method", `${n(f.nba_ml_pregame_vs_close_proportional.n)} games`, f.nba_ml_pregame_vs_close_proportional.model, f.nba_ml_pregame_vs_close_proportional.close, "close")],
        caption: "NBA winners, before the game. The sample is too small to call the difference real: the 95% interval includes zero under both methods.",
      };
    },
  },
  "knowledge-engine": {
    file: `${OUT}/mechanism_survival.json`,
    build: (d) => {
      const s = d.by_sport;
      const sum = (keys: string[], f: string) => keys.reduce((t, k) => t + need(s[k][f], `${k}.${f}`), 0);
      const groups: Array<[string, string[]]> = [["NBA", ["basketball_nba", "nba"]], ["MLB", ["mlb"]], ["Soccer", ["soccer"]], ["Tennis", ["tennis"]]];
      return {
        title: "About half of the testable entries held up; baseball beliefs did worst",
        unit: "Share of testable entries that held up in their own test",
        max: 1,
        rows: groups.map(([name, k]) => {
          const [held, tested] = [sum(k, "n_confirmed"), sum(k, "n_testable")];
          return bar(name, held / tested, (v) => pct(v), `${held} of ${tested}`);
        }),
        caption: `${n(d.overall.n_testable)} testable entries. Repeat runs of one idea each count. Holding up in one test does not mean an idea is used in a forecast.`,
      };
    },
  },
  "operations-reliability": {
    file: "docs/evidence/DESK_UPTIME_2026-10-20.json",
    build: (d) => ({
      title: "Most days left a record, but few left a complete one",
      unit: "Number of days",
      max: need(d.days, "days"),
      rows: [bar("Complete scored record", d.scored_complete, n), bar("Partial record", d.scored_partial, n), bar("No record", d.no_receipt_days, n)],
      caption: `${n(d.days)} days, ${d.window[0]} to ${d.window[1]}, on one laptop. A partial record names the step that stopped.`,
    }),
  },
  "entity-atlas": {
    file: `${OUT}/site_manifest.json`,
    build: () => {
      const files: Array<[string, string]> = [["mlb_batters", "MLB batters"], ["nba", "NBA players"], ["tennis", "Tennis players"], ["soccer", "Soccer teams"], ["mlb_pitch", "MLB pitch types and groups"], ["nba_teams", "NBA teams"], ["calibration", "Forecast checks"]];
      return {
        title: "Most cards are single players in baseball, basketball and tennis",
        unit: "Number of cards",
        rows: files.map(([id, label]) => bar(label, load(`${OUT}/atlas_${id}_manifest.json`).n_entries, n)),
        caption: "A full count from the seven card lists beside this file (atlas_*_manifest.json). A card describes past data; it is not a forecast.",
      };
    },
  },
  "novel-analytics": {
    file: `${OUT}/info_arrival_curve.json`,
    build: (d) => {
      const innings = Object.entries(d.checkpoints.mlb as Record<string, { n: number; model_brier: number; market_brier: number }>).filter(([k]) => Number(k) <= 9);
      return {
        title: "One of the measurements: both forecasts sharpen by inning, and the market is ahead in each",
        unit: BRIER,
        rows: innings.map(([k, c]) => pair(`Inning ${k}`, `${n(c.n)} moments`, c.model_brier, c.market_brier)),
        caption: "MLB games, nine innings; extra innings are left out because few games reach them. Moments of one game are not independent.",
      };
    },
  },
  "true-intelligence": {
    file: `${OUT}/cf_star_removal.json`,
    build: (d) => ({
      title: "The largest estimated drops when one player is taken out",
      unit: "Estimated chance of beating an average team on a neutral court",
      max: 1,
      rows: (d.teams as Array<{ player_name: string; team_abbr: string; p_win_with: number; p_win_without: number }>).slice(0, 6).map((t) => ({
        label: t.player_name, note: t.team_abbr,
        bars: [{ name: "with", value: need(t.p_win_with, t.team_abbr), text: pct(t.p_win_with) }, { series: "light" as const, name: "without", value: need(t.p_win_without, t.team_abbr), text: pct(t.p_win_without) }] })),
      caption: `Six of the ${n(d.n_teams)} NBA teams in the file, season 2024-25. These are what-if sums and too large to take literally: each team is shown without the player whose time on court went best for it, and the estimate also counts the teammates who shared the floor with him.`,
    }),
  },
};

function load(file: string): any {
  return JSON.parse(readFileSync(join(process.cwd(), "..", file), "utf-8").replace(/\bNaN\b/g, "null"));
}

export function claimChart(slug: string): ClaimChart | null {
  const c = Object.hasOwn(CHARTS, slug) ? CHARTS[slug] : null;
  return c ? { ...c.build(load(c.file)), file: c.file } : null;
}
export const CLAIM_CHART_SLUGS = Object.keys(CHARTS);
