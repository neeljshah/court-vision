import type { Metadata } from "next";
import Link from "next/link";
import { ResidualAnatomy } from "@/components/analytics/residual-anatomy/ResidualAnatomy";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadResidualAnatomy } from "@/lib/analytics/residualAnatomy.server";
import "./residual-anatomy.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/residual-anatomy/", {
  title: "Residual anatomy",
  description: "Published residual volume and per-row residuals by time and probability bucket.",
});

export default function ResidualAnatomyPage() {
  const data = loadResidualAnatomy();
  return <div className="ra-page">
    <p className="ra-kicker">Calibration / Residual anatomy</p>
    <h1>Where the in-game forecast error sits.</h1>
    <p className="ra-intro">These grids show where our in-game win forecasts missed, by stage of the game (rows) and by the probability the model gave (columns). The error of one forecast is the distance between that probability and the result: 1 if the forecast outcome happened, 0 if it did not, and 0.5 for a drawn soccer match. Switch between the number of forecasts, the average error and the total error. A cell can have a large total simply because it holds many forecasts.</p>
    <section className="ra-explanation" aria-labelledby="ra-explanation-title">
      <h2 id="ra-explanation-title">Absolute residual is not reducible miscalibration</h2>
      <p>A forecast near 50% can have a large absolute residual on an individual resolved outcome while still being calibrated across comparable forecasts. Total absolute residual mass also grows with the number of rows. These fields describe recorded residual volume and per-row residual; they do not establish a correctable calibration gap or its cause.</p>
      <p>That caution does not mean every cell is well calibrated. In international soccer, minutes 45-60, the model forecasts below 20% averaged 8.4% and the average result was 57.3% over 410 rows; in minutes 75-90+ they averaged 6.6% against 56.0% over 367 rows. A drawn match counts as half in those averages, so they are not the share of rows won. MLB has smaller gaps: from the seventh inning on, forecasts of 20% to 40% averaged 26.2% and the event happened in 8.4% of 617 rows. Rows from one game share one result, and the soccer corpus has only 27 matches, so read these as recorded gaps, not precise rates. The <Link href="/analytics/state-reliability">state reliability page</Link> lists them cell by cell.</p>
      <p>Use the <Link href="/analytics/calibration">calibration reliability view</Link> to compare forecasts with observed frequency across bins, and <Link href="/analytics/score-decomposition">score decomposition</Link> to inspect the published Brier components.</p>
    </section>
    <InspectorReadingTrail id="residual-anatomy" />
    <ResidualAnatomy data={data} />
  </div>;
}
