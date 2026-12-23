import type { Metadata } from "next";
import { ScoreDecomposition } from "@/components/analytics/score-decomposition/ScoreDecomposition";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadScoreDecomposition } from "@/lib/analytics/scoreDecomposition";
import "./score-decomposition.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/score-decomposition/", {
  title: "Score decomposition",
  description: "Published Brier score components and reconstruction remainders.",
});

export default function ScoreDecompositionPage() {
  const { sports, asOf } = loadScoreDecomposition();
  return <div className="sd-page"><p className="sd-kicker">Calibration / Brier audit</p><h1>What the Brier score is made of.</h1><p className="sd-intro">The Brier score is the average squared error of a probability forecast; lower is better. In both sports here the in-game model scores worse than the market. This page splits each score into three parts: reliability (how far forecasts sit from what happened; lower is better), resolution (how well forecasts separate likely from unlikely outcomes; higher is better), and uncertainty (how evenly the outcomes were split, the same for model and market).</p><p className="sd-intro">The parts are computed from ten probability bins, and their total differs from the published score. The table shows that difference for every row.</p><InspectorReadingTrail id="score-decomposition" /><ScoreDecomposition sports={sports} asOf={asOf} /></div>;
}
