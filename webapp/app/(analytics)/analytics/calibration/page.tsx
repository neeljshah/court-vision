// /analytics/calibration/ -- the T2 calibration page (DESIGN_PRINCIPLES section 3): header with
// the pregame chart, the generated verdict sentence (CalibrationIntro) and status line; pregame verdict table; in-play
// scores after the data repair; the older in-play rows, dated; reliability diagrams with game-cluster intervals, then every bin as a row; Brier decomposition;
// sharpness; coverage; inspector links; common footer (Limitations,
// Reproduce, Source path, Change log). Build-time only.
import type { Metadata } from "next";
import Link from "next/link";
import { BinIntervals } from "@/components/analytics/calibration/BinIntervals";
import { CalibrationReliability } from "@/components/analytics/calibration/CalibrationReliability";
import { Term } from "@/components/evidence";
import { CalibrationIntro } from "@/components/analytics/calibration/CalibrationIntro";
import { CalibrationVerdictTable, PlainVerdict, SPORT, verdictRows } from "@/components/analytics/calibration/CalibrationVerdictTable";
import { InPlayAfterRepair, InPlayRecord, marketRows, score, sportFor } from "@/components/analytics/calibration/CalibrationInPlay";
import { CalibrationDisagreement } from "@/components/analytics/calibration/CalibrationDisagreement";
import { CalibrationDecomposition } from "@/components/analytics/calibration/CalibrationDecomposition";
import { CalibrationSharpness } from "@/components/analytics/calibration/CalibrationSharpness";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { Receipt } from "@/components/analytics/Receipt";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import { QuotedOnList } from "@/components/analytics/QuotedOnList";
import { loadCalibrationReliability } from "@/lib/analytics/calibrationReliability";
import { canonicalFigures, CANONICAL_PATH } from "@/lib/canonicalFigures.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { HowToReadReliability, ReliabilityReading } from "@/components/charts/HowToReadReliability";
import { count } from "@/components/charts/answerMath";
import { Fold, PageContents } from "@/components/charts/PageDepth";
import { CalibrationMonths, CalibrationSamples, MarketGapSection, PregameGaps } from "@/components/analytics/calibration/CalibrationDepth";
import { MarketComparisonGuide, SampleSizeTable, VerdictWords } from "./ComparisonGuide";
import "./calibration.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/calibration/", {
  title: "Calibration: forecasts against the market",
  description: "How the forecasts score beside the market price, by sport and market, with sample sizes, 95% intervals and reliability charts.",
});

export default function CalibrationPage() {
  const series = loadCalibrationReliability();
  const meta = series[0]?.meta;
  const markets = marketRows();
  const ci = meta?.ciPct || [null, null];
  const rows = verdictRows(canonicalFigures());
  const pregame = rows.filter((f) => f.n_unit !== "games");
  const trails = pregame.filter((f) => f.verdict === "TRAILS_CLOSE").length;
  const asOf = pregame.map((f) => f.as_of).sort().pop() ?? null;
  const nba = pregame.filter((f) => f.sport === "nba");
  const resolved = pregame.filter((f) => f.ci95 && f.ci95[0] > 0);
  const unresolved = pregame.filter((f) => f.ci95 && f.ci95[0] <= 0 && f.ci95[1] >= 0);
  const sports = Array.from(new Set(series.map((s) => s.sport)));

  return <div className="calibration-page">
    <h1 className="calibration-title">Calibration against the market</h1>
    <PageAnswer
      question="Do these forecasts score better than the market price?"
      answer={<>No. In {resolved.length} of the {pregame.length} comparisons made before the game ({resolved.map((f) => `${SPORT[f.sport] ?? f.sport} ${f.market}${f.key === "soccer_ou25_pregame_vs_close" ? ", provisional" : ""}`).join("; ")}) the model scores worse than the closing price and the 95% interval on the gap excludes zero.{unresolved.length ? <> In the other {unresolved.length}{unresolved.every((f) => f.sport === nba[0]?.sport && f.n === nba[0]?.n) ? <> (the same {count(nba[0]?.n)} NBA games, counted under two ways of removing the bookmaker margin)</> : null} the interval includes zero, so the sample cannot tell.</> : null} During the game, on the repaired recordings, the model also scores worse than the market ({markets.filter(([, row]) => row.scored).map(([id, row]) => `${sportFor(id)} ${score(row.model_brier)} against ${score(row.market_brier)}, ${count(row.n_files)} games`).join("; ")}), with no interval published. The {rows.length - pregame.length} <a href="#record-h">older in-play results</a> come from recordings that later failed a data check, so they are not counted here.</>}
      sample={<>Before the game: {pregame.filter((f, i) => pregame.findIndex((g) => g.sport === f.sport && g.market === f.market) === i).map((f) => `${SPORT[f.sport] ?? f.sport} ${f.market} ${count(f.n)}`).join("; ")} games. Each row of the <a href="#verdicts-h">table below</a> prints its gap and 95% interval.</>}
      notShown={<>Whether any forecast could be used against a market. The soccer O/U 2.5 row is provisional, and the capture time of the NBA price is unverified: see the notes under the table.</>}
    />
    <PregameGaps />
    <PageContents items={[["gaps-h", "Gaps to the market"], ["verdicts-h", "Verdict table"], ["market-h", "In play, after the repair"], ["disagree-h", "When they disagree"], ["record-h", "Older in-play results"], ["samples-h", "Samples by sport"], ["reliability-h", "Reliability diagrams"], ["bin-intervals-h", "Every bin with its interval"], ["months-h", "Month by month"], ["decomp-h", "Brier decomposition"], ["sharp-h", "Sharpness"], ["limits-h", "Limitations and sources"]]} />
    <MarketGapSection />
    <CalibrationIntro figures={canonicalFigures()} />
    <p className="cal-status" data-testid="status-line">
      Status: <PlainVerdict verdict="TRAILS_CLOSE" /> on {trails} of {pregame.length} pregame rows &middot; as of {asOf ?? "not staged"}
      <ReceiptChip sourceArtifact={CANONICAL_PATH} asOf={asOf} verified="edge_claimed:false" verdict="TRAILS_CLOSE" />
    </p>

    <section className="calibration-section" aria-labelledby="verdicts-h">
      <h2 id="verdicts-h">Verdict table</h2>
      <p><Term id="brier">Brier</Term> is the mean squared error of the probability; lower is better. The 0.2500 baseline is a constant 50% forecast. These rows are forecasts made before the game, one per game. Where the interval includes zero the verdict is &quot;cannot tell&quot;. It adds &quot;sample too small&quot; when the measured gap is also under the row&apos;s <Term id="mde">minimum detectable effect</Term>. That means not resolved; it does not mean equal. The two NBA rows are the same {count(nba[0]?.n)} games under two ways of removing the vig.</p>
      <CalibrationVerdictTable figures={pregame} />
      <Fold summary="More on this table: sample sizes, which numbers compare with a market, and the verdict words">
        <SampleSizeTable rows={rows} />
        <MarketComparisonGuide rows={rows} />
        <VerdictWords rows={rows} />
      </Fold>
    </section>

    <InPlayAfterRepair />
    <CalibrationDisagreement />
    <InPlayRecord figures={rows.filter((f) => f.n_unit === "games")} />

    <CalibrationSamples />

    <section className="calibration-section" aria-labelledby="reliability-h">
      <h2 id="reliability-h">Reliability diagrams with game-cluster intervals</h2>
      <p>Each point is one probability bin: mean forecast against observed frequency, with the diagonal as the calibrated reference. Intervals use {meta?.nBoot?.toLocaleString("en-US") || "unpublished"} bootstrap resamples clustered by {meta?.clusterUnit === "game_id" ? "game" : meta?.clusterUnit || "the published cluster unit"} ({ci[0] ?? "?"}% to {ci[1] ?? "?"}%). Bins under the {meta?.minGamesPerBinFloor ?? "published"}-game floor are hollow and marked below floor. The strip under the chart prints how many ticks and how many games each bin holds.</p>
      <HowToReadReliability series={series} />
      <InspectorReadingTrail id="calibration" />
      <CalibrationReliability series={series} />
      <ReliabilityReading series={series} />
    </section>

    <BinIntervals />

    <CalibrationMonths />

    <section className="calibration-section" aria-labelledby="decomp-h">
      <h2 id="decomp-h">Brier decomposition</h2>
      <p><Term id="calibration-vs-resolution">Murphy decomposition</Term>: Brier = reliability - resolution + uncertainty, computed from the published bins. The binned total does not equal the published Brier exactly. For MLB the difference is under 0.002, from spread inside the bins. For international soccer it is about 0.035, mostly because drawn games are scored as 0.5 while this formula assumes every outcome is 0 or 1, so read the soccer split as approximate.</p>
      <CalibrationDecomposition series={series} />
    </section>

    <section className="calibration-section" aria-labelledby="sharp-h">
      <h2 id="sharp-h">Sharpness</h2>
      <p>How forecasts spread across the probability bins. A sharper forecaster puts more forecasts near 0% and 100%; sharpness is only useful when the bins above stay calibrated.</p>
      <div className="cal-pair">{sports.map((s) => <CalibrationSharpness key={s} series={series} sport={s} />)}</div>
    </section>

    <section className="calibration-section" aria-labelledby="coverage-h">
      <h2 id="coverage-h">Coverage</h2>
      <p data-testid="coverage">Coverage of interval forecasts: <PlainVerdict verdict="NOT_TESTABLE" /> in this snapshot. The rows above are binary probabilities; no nominal-level interval forecasts are published here, so no empirical coverage is printed.</p>
    </section>

    <section className="calibration-section" aria-labelledby="inspect-h">
      <h2 id="inspect-h">Inspectors</h2>
      <p>Pages that open one part of this result in more detail.</p>
      <ul>
        <li><Link href="/analytics/state-reliability/">Calibration by game phase</Link>: compare forecast ranges within each phase. The model and market group observations separately.</li>
        <li><Link href="/analytics/research/calibration-by-game-checkpoint/">Calibration by game checkpoint</Link>: checkpoint evidence from other corpora.</li>
        <li><Link href="/analytics/forecaster/">Forecaster</Link>: our in-game forecast against our own pregame forecast, not the market.</li>
        <li><Link href="/analytics/compare/?pack=calibration">Compare calibration checkpoints</Link>: two published calibration cards side by side.</li>
        <li>Each row of the folded table under the reliability diagram has an Inspect button that opens that bin&apos;s worked example.</li>
      </ul>
    </section>

    <section className="cal-limits" aria-labelledby="limits-h">
      <h2 id="limits-h">Limitations</h2>
      <ul>
        <li>Sample and independence: reliability n counts ticks; ticks within a game are not independent, which is why intervals are clustered by game.</li>
        <li>Scope: reliability bins cover MLB and international soccer only; the pregame verdicts come from one recompute memo dated 2026-09-24. In-game checkpoint comparisons for NBA win probability, MLB run totals and margins, and soccer win probability are not in the tables above; the win-probability ones are in the chart of all the gaps, and section B of <a href="https://github.com/neeljshah/court-vision/blob/master/EVIDENCE.md">EVIDENCE.md</a> discusses the main ones.</li>
        <li>What this does not establish: a calibrated forecast that trails or matches the market is not a reason to trade against it.</li>
      </ul>
      <h3>Reproduce</h3>
      <p><code>python scripts/platformkit/analytics_showcase/check_all.py</code> re-checks the committed showcase files on a fresh clone. The pregame rows were computed with <code>python -m scripts.platformkit.eval_gate.dm_recompute_pregame</code>, which needs private data and cannot be rerun from the public repository. The in-play rows also come from private data.</p>
      <h3>Source path</h3>
      <p><code>{CANONICAL_PATH}</code>; <code>webapp/public/data/showcase/calibration_stability.json</code>; <code>calibration_by_market_type.json</code>, <code>market_disagreement_profile.json</code> and <code>calibration_over_time.json</code> in the same folder; <code>docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md</code></p>
      <h3>Quoted on</h3>
      <QuotedOnList artifact="docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md" />
      <QuotedOnList artifact="calibration_stability.json" />
      <h3>Change log</h3>
      <p>2026-12-30: added the chart of every probability bin with its 95% interval.</p>
      <p>2026-12-30: the pregame chart moved to the top; the verdicts read in plain words; the reference tables fold under a summary line; the reliability and sharpness charts have a layout for phones.</p>
      <p>2026-12-30: the in-play results now have their own two sections, the repaired recordings first and the older ones as a dated record; the opening counts pregame rows only. Added the monthly gap table and the chart by size of disagreement.</p>
      <p>2026-12-30: added the chart of the gaps to the market, the samples by sport, the month-by-month chart and the count strip under the reliability diagram; the verdict table now keeps its columns down to 900 px.</p>
      <p>2026-12-30: added the short answer, the guide to market comparisons, the sample-size table and the chart-reading guide.</p>
      <p>2026-12-22: corrected the soccer baseline, the underpowered rule and the notes on scope and reproduction.</p>
      <p>2026-10-20: rebuilt the page with a verdict table, the Brier decomposition, and sharpness and coverage sections.</p>
    </section>
    <div className="calibration-receipt"><Receipt sourceArtifact="public/data/showcase/calibration_stability.json" asOf={meta?.asOf || undefined} label="descriptive_only" verdict="descriptive_only" /></div>
  </div>;
}
