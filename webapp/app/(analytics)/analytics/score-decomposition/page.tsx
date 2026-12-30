import type { Metadata } from "next";
import { ScoreDecomposition } from "@/components/analytics/score-decomposition/ScoreDecomposition";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadScoreDecomposition } from "@/lib/analytics/scoreDecomposition";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { count, sportName } from "@/components/charts/answerMath";
import { snapshot } from "@/lib/analytics/labHelpers";
import "./score-decomposition.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/score-decomposition/", {
  title: "Score decomposition",
  description: "Why the in-game model scores worse than the market: Brier scores for MLB and international soccer split into reliability, resolution and uncertainty.",
});

export default function ScoreDecompositionPage() {
  const { sports, asOf } = loadScoreDecomposition();
  const games = snapshot<{ sports: Record<string, { n_games: number }> }>("calibration_stability").sports;
  const answers = sports.flatMap(({ sport, rows }) => {
    const model = rows.find((row) => row.side === "model");
    const market = rows.find((row) => row.side === "market");
    if (model?.brier == null || market?.brier == null || model.reliability === null || market.reliability === null || model.resolution === null || market.resolution === null) return [];
    const calibration = model.reliability - market.reliability;
    const separation = market.resolution - model.resolution;
    return [{ sport, n: model.n, model: model.brier, market: market.brier, calibration, separation }];
  });
  return <div className="sd-page"><p className="sd-kicker">Calibration / Parts of the Brier score</p><h1>What the Brier score is made of.</h1>
    <PageAnswer
      question="Why does the in-game model score worse than the market?"
      answer={<>{answers.map((a) => `${sportName(a.sport)}: Brier ${a.model.toFixed(4)} for the model against ${a.market.toFixed(4)} for the market, and more of the gap comes from ${a.separation > a.calibration ? "separating likely from unlikely outcomes less well" : "probabilities that sit further from what happened"} (${a.separation.toFixed(4)} from separation, ${a.calibration.toFixed(4)} from calibration).`).join(" ")}</>}
      sample={<>{answers.map((a) => `${sportName(a.sport)} ${count(a.n)} ticks from ${count(games[a.sport]?.n_games)} games`).join("; ")}. No interval is published for the parts.</>}
      notShown={<>Pregame forecasts, and whether the split would hold in other games. The soccer split is approximate, because drawn games are scored as 0.5.</>}
    />
    <p className="sd-intro">The Brier score is the average squared error of a probability forecast; lower is better. This page splits each score into three parts: reliability (how far forecasts sit from what happened; lower is better), resolution (how well forecasts separate likely from unlikely outcomes; higher is better), and uncertainty (how evenly the outcomes were split, the same for model and market).</p><p className="sd-intro">The parts are computed from ten probability bins, and their total differs from the published score. The table shows that difference for every row.</p><InspectorReadingTrail id="score-decomposition" /><p className="pa-reading">In the table, &quot;reconstructed Brier&quot; is the score rebuilt from the three parts, and &quot;signed remainder&quot; is how far that misses the published score.</p><ScoreDecomposition sports={sports} asOf={asOf} /></div>;
}
