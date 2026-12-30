// /analytics/calibration/ -- the T2 calibration page (DESIGN_PRINCIPLES section 3): header with
// the generated verdict sentence (CalibrationIntro) and status line; verdict table
// (CANONICAL_FIGURES); reliability diagrams with game-cluster intervals; Brier decomposition;
// sharpness; coverage; inspector links; summary by market; common footer (Limitations,
// Reproduce, Source path, Change log). Build-time only.
import type { Metadata } from "next";
import Link from "next/link";
import { CalibrationReliability } from "@/components/analytics/calibration/CalibrationReliability";
import { Term, VerdictLabel } from "@/components/evidence";
import { CalibrationIntro } from "@/components/analytics/calibration/CalibrationIntro";
import { CalibrationVerdictTable, SPORT, verdictRows } from "@/components/analytics/calibration/CalibrationVerdictTable";
import { CalibrationDecomposition, CalibrationSharpness } from "@/components/analytics/calibration/CalibrationDecomposition";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { Receipt } from "@/components/analytics/Receipt";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import { QuotedOnList } from "@/components/analytics/QuotedOnList";
import { loadCalibrationReliability } from "@/lib/analytics/calibrationReliability";
import { snapshot } from "@/lib/analytics/labHelpers";
import { canonicalFigures, CANONICAL_PATH } from "@/lib/canonicalFigures.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { HowToReadReliability, ReliabilityReading } from "@/components/charts/HowToReadReliability";
import { count } from "@/components/charts/answerMath";
import { PageContents } from "@/components/charts/PageDepth";
import { CalibrationMonths, CalibrationSamples, MarketGapSection } from "@/components/analytics/calibration/CalibrationDepth";
import { MarketComparisonGuide, SampleSizeTable, VerdictWords } from "./ComparisonGuide";
import { drawBaselines } from "./drawShare.server";
import "./calibration.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/calibration/", {
  title: "Calibration: forecasts against the market",
  description: "How the forecasts score beside the market price, by sport and market, with sample sizes, 95% intervals and reliability charts.",
});

type MarketType = {
  description?: string; scored?: boolean; n_rows?: number; n_files?: number;
  model_brier?: number | null; market_brier?: number | null; model_ece?: number | null; market_ece?: number | null;
};
type MarketArtifact = { market_types?: Record<string, MarketType> };

const sportFor = (id: string) => (id.startsWith("mlb_") ? "MLB" : id.startsWith("soccer_") ? "International soccer" : id);
// Soccer draws are graded 0.5, which a constant 50% forecast matches exactly (drawShare.server.ts).
const baselineFor = (id: string) => (id.startsWith("soccer_") ? drawBaselines().after : 0.25).toFixed(4);
const score = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? v.toFixed(4) : "Not scored");

export default function CalibrationPage() {
  const series = loadCalibrationReliability();
  const meta = series[0]?.meta;
  const markets = Object.entries(snapshot<MarketArtifact>("calibration_by_market_type").market_types || {});
  const soccerAfter = markets.find(([id]) => id === "soccer_match")?.[1].n_files;
  const ci = meta?.ciPct || [null, null];
  const rows = verdictRows(canonicalFigures());
  const pregame = rows.filter((f) => f.n_unit !== "games");
  const trails = pregame.filter((f) => f.verdict === "TRAILS_CLOSE").length;
  const behind = rows.filter((f) => f.verdict === "BEHIND").length;
  const asOf = rows.map((f) => f.as_of).sort().pop() ?? null;
  const soccerInplay = rows.find((f) => f.key === "soccer_ingame_vs_kalshi_mid");
  const nba = pregame.filter((f) => f.sport === "nba");
  const resolved = pregame.filter((f) => f.ci95 && f.ci95[0] > 0);
  const unresolved = pregame.filter((f) => f.ci95 && f.ci95[0] <= 0 && f.ci95[1] >= 0);
  const sports = Array.from(new Set(series.map((s) => s.sport)));

  return <div className="calibration-page">
    <h1 className="calibration-title">Calibration against the market</h1>
    <PageAnswer
      question="Do these forecasts score better than the market price?"
      answer={<>No. In {resolved.length} of the {pregame.length} comparisons made before the game ({resolved.map((f) => `${SPORT[f.sport] ?? f.sport} ${f.market}${f.key === "soccer_ou25_pregame_vs_close" ? ", provisional" : ""}`).join("; ")}) the model scores worse than the closing price and the 95% interval on the gap excludes zero.{unresolved.length ? <> In the other {unresolved.length}{unresolved.every((f) => f.sport === nba[0]?.sport && f.n === nba[0]?.n) ? <> (the same {count(nba[0]?.n)} NBA games, counted under two ways of removing the bookmaker margin)</> : null} the interval includes zero, so the sample cannot tell.</> : null} During the game, on the repaired recordings, the model also scores worse than the market ({markets.filter(([, row]) => row.scored).map(([id, row]) => `${sportFor(id)} ${score(row.model_brier)} against ${score(row.market_brier)}, ${count(row.n_files)} games`).join("; ")}), with no interval published. The {rows.length - pregame.length} older in-play rows in the verdict table come from recordings that later failed a data check, so they are not counted here.</>}
      sample={<>Before the game: {pregame.filter((f, i) => pregame.findIndex((g) => g.sport === f.sport && g.market === f.market) === i).map((f) => `${SPORT[f.sport] ?? f.sport} ${f.market} ${count(f.n)}`).join("; ")} games. Each row of the <a href="#verdicts-h">table below</a> prints its gap and 95% interval.</>}
      notShown={<>Whether any forecast could be used against a market. The soccer O/U 2.5 row is provisional, and the capture time of the NBA price is unverified: see the notes under the table.</>}
    />
    <PageContents items={[["gaps-h", "Gaps to the market"], ["verdicts-h", "Verdict table"], ["samples-h", "Samples by sport"], ["reliability-h", "Reliability diagrams"], ["months-h", "Month by month"], ["decomp-h", "Brier decomposition"], ["sharp-h", "Sharpness"], ["market-h", "Summary by market"], ["limits-h", "Limitations and sources"]]} />
    <MarketGapSection />
    <CalibrationIntro figures={canonicalFigures()} />
    <p className="cal-status" data-testid="status-line">
      Status: <VerdictLabel verdict="TRAILS_CLOSE" qualifier={false} /> on {trails} of {pregame.length} pregame rows,{" "}
      <VerdictLabel verdict="BEHIND" qualifier={false} /> on {behind} of {rows.length - pregame.length} in-play rows &middot; as of {asOf ?? "not staged"}
      <ReceiptChip sourceArtifact={CANONICAL_PATH} asOf={asOf} verified="edge_claimed:false" verdict="TRAILS_CLOSE" />
    </p>

    <section className="calibration-section" aria-labelledby="verdicts-h">
      <h2 id="verdicts-h">Verdict table</h2>
      <p><Term id="brier">Brier</Term> is the mean squared error of the probability; lower is better. The 0.2500 baseline is a constant 50% forecast. On international soccer, drawn games are graded 0.5, so the same constant forecast scores about {drawBaselines().before.toFixed(4)} on the {count(soccerInplay?.n)}-game in-play row, and the model&apos;s {soccerInplay?.model?.toFixed(4) ?? "score"} is worse than that. That row was measured before the join repair. After the repair, on the {soccerAfter ?? "kept"} games in the <a href="#market-h">summary by market</a>, the same constant forecast scores {baselineFor("soccer_match")}: fewer drawn observations remain, which raises its error. <VerdictLabel verdict="MATCHES_CLOSE" qualifier={false} /> carries <VerdictLabel verdict="UNDERPOWERED" qualifier={false} /> where the interval includes zero and the measured gap is smaller than the row&apos;s <Term id="mde">minimum detectable effect</Term>: not resolved, not parity. The two NBA rows are the same {count(nba[0]?.n)} games under two ways of removing the vig.</p>
      <CalibrationVerdictTable figures={canonicalFigures()} />
      <MarketComparisonGuide rows={rows} />
      <SampleSizeTable rows={rows} />
      <VerdictWords rows={rows} />
    </section>

    <CalibrationSamples />

    <section className="calibration-section" aria-labelledby="reliability-h">
      <h2 id="reliability-h">Reliability diagrams with game-cluster intervals</h2>
      <p>Each point is one probability bin: mean forecast against observed frequency, with the diagonal as the calibrated reference. Intervals use {meta?.nBoot?.toLocaleString("en-US") || "unpublished"} bootstrap resamples clustered by {meta?.clusterUnit === "game_id" ? "game" : meta?.clusterUnit || "the published cluster unit"} ({ci[0] ?? "?"}% to {ci[1] ?? "?"}%). Bins under the {meta?.minGamesPerBinFloor ?? "published"}-game floor are hollow and marked below floor. The strip under the chart prints how many ticks and how many games each bin holds.</p>
      <HowToReadReliability series={series} />
      <InspectorReadingTrail id="calibration" />
      <CalibrationReliability series={series} />
      <ReliabilityReading series={series} />
    </section>

    <CalibrationMonths />

    <section className="calibration-section" aria-labelledby="decomp-h">
      <h2 id="decomp-h">Brier decomposition</h2>
      <p><Term id="calibration-vs-resolution">Murphy decomposition</Term>: Brier = reliability - resolution + uncertainty, computed from the published bins. The binned total does not equal the published Brier exactly. For MLB the difference is under 0.002, from spread inside the bins. For international soccer it is about 0.035, mostly because drawn games are scored as 0.5 while this formula assumes every outcome is 0 or 1, so read the soccer split as approximate.</p>
      <CalibrationDecomposition series={series} />
    </section>

    <section className="calibration-section" aria-labelledby="sharp-h">
      <h2 id="sharp-h">Sharpness</h2>
      <p>How forecasts spread across the probability bins. A sharper forecaster puts more forecasts near 0% and 100%; sharpness is only useful when the bins above stay calibrated.</p>
      {sports.map((s) => <CalibrationSharpness key={s} series={series} sport={s} />)}
    </section>

    <section className="calibration-section" aria-labelledby="coverage-h">
      <h2 id="coverage-h">Coverage</h2>
      <p data-testid="coverage">Coverage of interval forecasts: <VerdictLabel verdict="NOT_TESTABLE" qualifier={false} /> in this snapshot. The rows above are binary probabilities; no nominal-level interval forecasts are published here, so no empirical coverage is printed.</p>
    </section>

    <section className="calibration-section" aria-labelledby="inspect-h">
      <h2 id="inspect-h">Inspectors</h2>
      <p>Pages that open one part of this result in more detail.</p>
      <ul>
        <li><Link href="/analytics/state-reliability/">Calibration by game phase</Link>: compare forecast ranges within each phase. The model and market group observations separately.</li>
        <li><Link href="/analytics/research/calibration-by-game-checkpoint/">Calibration by game checkpoint</Link>: checkpoint evidence from other corpora.</li>
        <li><Link href="/analytics/forecaster/">Forecaster</Link>: our in-game forecast against our own pregame forecast, not the market.</li>
        <li><Link href="/analytics/compare/?pack=calibration">Compare calibration checkpoints</Link>: two published calibration cards side by side.</li>
        <li>Each row of the reliability table has an Inspect bin control that opens that bin&apos;s worked example.</li>
      </ul>
    </section>

    <section className="calibration-section" aria-labelledby="market-h">
      <h2 id="market-h">Summary by market</h2>
      <p>Published Brier (lower is better) and expected calibration error (ECE: the average distance between forecast and observed frequency across bins, weighted by the number of rows), where resolved outcomes exist. Rows are in-game ticks, not games: {markets.filter(([, row]) => row.scored).map(([id, row]) => `${count(row.n_files)} ${id.startsWith("mlb_") ? "MLB" : "international soccer"} games`).join(" and ")}. No interval is published for the difference between model and market in this table. On the soccer games the model scores worse than the constant 50% baseline, which is {baselineFor("soccer_match")} there because drawn games are graded 0.5. MLB run totals are not scored because those rows have no resolved outcome.</p>
      <div className="calibration-table-wrap" role="region" aria-label="Calibration summary by market" data-scroll-region tabIndex={0}>
        <table className="calibration-table"><thead><tr><th scope="col">Sport</th><th scope="col">Market</th><th scope="col">Model Brier (lower is better)</th><th scope="col">Market Brier</th><th scope="col">Baseline Brier</th><th scope="col">Model ECE</th><th scope="col">Market ECE</th><th scope="col">n rows</th></tr></thead>
          <tbody>{markets.map(([id, row]) => <tr key={id}><td>{sportFor(id)}</td><td>{row.description || id}</td><td>{score(row.model_brier)}</td><td>{score(row.market_brier)}</td><td>{row.scored === true ? baselineFor(id) : "Not scored"}{row.scored === true && id.startsWith("soccer_") && row.n_files ? <> <small>(after repair, {row.n_files} games)</small></> : null}</td><td>{score(row.model_ece)}</td><td>{score(row.market_ece)}</td><td>{typeof row.n_rows === "number" ? row.n_rows.toLocaleString("en-US") : "Not published"}</td></tr>)}</tbody></table>
      </div>
    </section>

    <section className="cal-limits" aria-labelledby="limits-h">
      <h2 id="limits-h">Limitations</h2>
      <ul>
        <li>Sample and independence: reliability n counts ticks; ticks within a game are not independent, which is why intervals are clustered by game.</li>
        <li>Scope: reliability bins cover MLB and international soccer only; the pregame verdicts come from one recompute memo dated 2026-09-24. In-game checkpoint comparisons for NBA win probability, MLB run totals and margins, and soccer win probability are not in the verdict table; the win-probability ones are in the first chart, and section B of <a href="https://github.com/neeljshah/court-vision/blob/master/EVIDENCE.md">EVIDENCE.md</a> discusses the main ones.</li>
        <li>What this does not establish: a calibrated forecast that trails or matches the market is not a reason to trade against it.</li>
      </ul>
      <h3>Reproduce</h3>
      <p><code>python scripts/platformkit/analytics_showcase/check_all.py</code> re-checks the committed showcase files on a fresh clone. The pregame rows were computed with <code>python -m scripts.platformkit.eval_gate.dm_recompute_pregame</code>, which needs private data and cannot be rerun from the public repository. The in-play rows also come from private data.</p>
      <h3>Source path</h3>
      <p><code>{CANONICAL_PATH}</code>; <code>webapp/public/data/showcase/calibration_stability.json</code>; <code>docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md</code></p>
      <h3>Quoted on</h3>
      <QuotedOnList artifact="docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md" />
      <QuotedOnList artifact="calibration_stability.json" />
      <h3>Change log</h3>
      <p>2026-12-30: added the chart of the gaps to the market, the samples by sport, the month-by-month chart and the count strip under the reliability diagram; the verdict table now keeps its columns down to 900 px.</p>
      <p>2026-12-30: added the short answer, the guide to market comparisons, the sample-size table and the chart-reading guide.</p>
      <p>2026-12-22: corrected the soccer baseline, the underpowered rule and the notes on scope and reproduction.</p>
      <p>2026-10-20: rebuilt the page with a verdict table, the Brier decomposition, and sharpness and coverage sections.</p>
    </section>
    <div className="calibration-receipt"><Receipt sourceArtifact="public/data/showcase/calibration_stability.json" asOf={meta?.asOf || undefined} label="descriptive_only" verdict="descriptive_only" /></div>
  </div>;
}
