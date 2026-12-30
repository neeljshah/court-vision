import type { Metadata } from "next";
import { CrossSportComparability } from "@/components/analytics/cross-sport-comparability/CrossSportComparability";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadCrossSportComparability } from "@/lib/analytics/crossSportComparability.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { PageContents } from "@/components/charts/PageDepth";
import { CheckpointGaps } from "@/components/analytics/cross-sport-comparability/CheckpointGaps";
import { SkillByPhase } from "@/components/analytics/cross-sport-comparability/SkillByPhase";
import { count, sportInText, sportName } from "@/components/charts/answerMath";
import "./cross-sport-comparability.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/cross-sport-comparability/", {
  title: "Cross-sport comparability",
  description: "Which sports publish a calibration score that can sit on one scale, which do not, and why.",
});

export default function CrossSportComparabilityPage() {
  const data = loadCrossSportComparability();
  const same = data.comparableRows.filter((row) => row.reliability_model !== null && row.reliability_market !== null);
  const worse = same.filter((row) => row.reliability_model! > row.reliability_market!).length;
  const others = data.capabilities.filter((item) => !same.some((row) => row.sport === item.sport)).map((item) => sportInText(item.sport).replace("Tennis", "tennis"));
  return <div className="csc-page"><p className="csc-kicker">Calibration / What can be compared</p><h1>Which calibration scores can be compared across sports?</h1>
    <PageAnswer
      question="Can the calibration of all the sports be put on one scale?"
      answer={<>Only for {same.length} of {data.capabilities.length} sports: {same.map((row) => `${sportInText(row.sport)} (model ${row.reliability_model!.toFixed(4)}, market ${row.reliability_market!.toFixed(4)})`).join(" and ")}. Lower is better; the model is worse than the market in {worse} of {same.length}.</>}
      sample={<>{same.map((row) => `${sportName(row.sport)} ${count(row.n)} in-game forecasts`).join("; ")}. Many come from the same game. No interval is published.</>}
      notShown={<>A ranking of sports. {others.join(" and ")} do not publish this score, and two sports are not enough for a general pattern.</>}
    />
    <PageContents items={[["capability-heading", "What each sport publishes"], ["supported-heading", "The two that compare"], ["skill-h", "Against a constant forecast"], ["checkpoint-gaps-h", "Gaps at fixed moments"], ["cross-samples-h", "How the samples differ"], ["unsupported-heading", "Rows held outside"]]} />
    <p className="csc-intro">Reliability measures how far forecast probabilities sit from how often the outcome actually happened, averaged over groups of similar forecasts. Here only the MLB and international soccer in-game win forecasts publish it for both the model and the market. The MLB totals, NBA and tennis results use different measurements, so this page lists them separately and says why.</p><InspectorReadingTrail id="cross-sport-comparability" /><CrossSportComparability data={data}><SkillByPhase /><CheckpointGaps /></CrossSportComparability></div>;
}
