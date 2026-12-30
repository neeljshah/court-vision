import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "@/components/analytics/Receipt";
import { StateReliability } from "@/components/analytics/state-reliability/StateReliability";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadStateReliability } from "@/lib/analytics/stateReliability.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { BUCKET_KEY, count, phaseName, sportInText, sportName, weightedGap } from "@/components/charts/answerMath";
import { PageContents, PlainTable, Depth } from "@/components/charts/PageDepth";
import { WidestPhase } from "@/components/analytics/state-reliability/WidestPhase";
import { SoccerAverages } from "@/components/analytics/state-reliability/SoccerAverages";
import { BrierByPhase } from "@/components/analytics/state-reliability/BrierByPhase";
import { GapOverGame } from "@/components/analytics/state-reliability/GapOverGame";
import { snapshot } from "@/lib/analytics/labHelpers";
import "./state-reliability.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/state-reliability/", {
  title: "State reliability",
  description: "How far in-game forecasts sat from what happened, by phase of the game, for MLB and international soccer, beside the market price.",
});

type Published = { sports: Record<string, { n_files: number; model_ece_n_weighted: number; market_ece_n_weighted: number }> };
const pp = (value: number) => `${(value * 100).toFixed(1)} points`;

export default function StateReliabilityPage() {
  const sports = loadStateReliability();
  const published = snapshot<Published>("state_conditioned_calibration").sports;
  const answers = sports.map(({ sport, rows, timeBuckets }) => {
    const model = rows.filter((row) => row.source === "model");
    const phases = timeBuckets.flatMap((time) => {
      const gap = weightedGap(model.filter((row) => row.timeBucket === time));
      return gap === null ? [] : [{ time, gap }];
    }).sort((a, b) => a.gap - b.gap);
    return { sport, low: phases[0], high: phases[phases.length - 1], total: published[sport] };
  }).filter((item) => item.low && item.total);
  const artifactDate = sports[0]?.artifactDate;
  return <div className="sr-page">
    <p className="sr-kicker">Calibration / By phase of the game</p>
    <h1>Where calibration changes during the game.</h1>
    <PageAnswer
      question="Are the in-game forecasts further off in some phases of a game than in others?"
      answer={<>In the recorded games, yes. {answers.map(({ sport, low, high }) => `${sportName(sport)}: the model's average gap was smallest in ${phaseName(low.time)} (${pp(low.gap)}) and largest in ${phaseName(high.time)} (${pp(high.gap)}).`).join(" ")} Over all phases the model's gap is larger than the market's in {answers.every(({ total }) => total.model_ece_n_weighted > total.market_ece_n_weighted) ? "both sports" : "some sports"} ({answers.map(({ sport, total }) => `${sportInText(sport)} ${pp(total.model_ece_n_weighted)} against ${pp(total.market_ece_n_weighted)}`).join("; ")}).</>}
      sample={<>{answers.map(({ sport, total }) => `${count(total.n_files)} ${sportInText(sport)} games`).join(" and ")}. Left out because they carry no inning or match minute: {sports.map(({ sport, nForecastObservations, nSkippedNoStateField }) => `${count(nSkippedNoStateField)} of ${count(nForecastObservations)} ${sportInText(sport)} forecasts`).join(" and ")}. No interval is published for these cells, so I cannot say the phases differ by more than chance.</>}
      notShown={<>A like-for-like test against the market. Each source is grouped by its own probability, so a model cell and a market cell with the same label can hold different moments.</>}
    />
    <PageContents items={[["phase-brier-h", "Score by phase, model and market"], ["gap-over-game-h", "How far apart they are"], ["widest-h", "The widest phase"], ["phase-sample-h", "Every phase, with its forecasts"], ["soccer-averages-h", "Why the averages differ by page"], ["phase-grid-h", "Gap in every cell"]]} />
    <BrierByPhase />
    <GapOverGame />
    <p className="sr-lede">Gap means the distance between the average forecast and how often the outcome happened, in percentage points, averaged over the cells by number of observations. In international soccer a drawn match counts as half in the observed frequency.</p>
    <p className="sr-lede">For aggregate reliability bins and bootstrap intervals, see <Link href="/analytics/calibration">Calibration reliability</Link>. Those bins summarize a different published grouping.</p>
    <p className="sr-artifact-date">Artifact date: {artifactDate || "date not published"}</p>
    <InspectorReadingTrail id="state-reliability" />
    <WidestPhase sports={sports} />
    <Depth id="phase-sample-h" title="Every phase, with its forecasts">
      <p>The average gap in each phase, and how many forecasts it rests on. Model and market are each grouped by their own forecast, so the two gaps are not a paired test. Games are published per sport, not per phase.</p>
      {sports.map(({ sport, rows, timeBuckets, nForecastObservations, nSkippedNoStateField }) => {
        const total = (time: string, source: string) => rows.filter((row) => row.timeBucket === time && row.source === source).reduce((sum, row) => sum + row.n, 0);
        const gap = (time: string, source: string) => { const value = weightedGap(rows.filter((row) => row.timeBucket === time && row.source === source)); return value === null ? "not published" : pp(value); };
        const smallest = (time: string) => Math.min(...rows.filter((row) => row.timeBucket === time && row.source === "model").map((row) => row.n));
        return <div key={sport}>
          <PlainTable title={`${sportName(sport)}: ${count(published[sport]?.n_files)} games, ${count(nForecastObservations)} forecasts`}
            head={["Phase", "Model's average gap", "Market's average gap", "Forecasts, model cells", "Forecasts, market cells", "Smallest model cell"]}
            rows={timeBuckets.map((time) => [phaseName(time), gap(time, "model"), gap(time, "market"), count(total(time, "model")), count(total(time, "market")), count(smallest(time))])} />
          <p className="pa-reading">{count(nSkippedNoStateField)} more forecasts carry no game state and are left out.</p>
        </div>;
      })}
    </Depth>
    <SoccerAverages />
    <Depth id="phase-grid-h" title="Gap in every cell"><p>{BUCKET_KEY}</p></Depth>
    <StateReliability sports={sports} />
    <div className="sr-receipt"><Receipt sourceArtifact="public/data/showcase/state_conditioned_calibration.json" label="descriptive_only" verdict="descriptive_only" /></div>
  </div>;
}
