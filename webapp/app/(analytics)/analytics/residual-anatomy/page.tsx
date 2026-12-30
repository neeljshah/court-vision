import type { Metadata } from "next";
import Link from "next/link";
import { ResidualAnatomy } from "@/components/analytics/residual-anatomy/ResidualAnatomy";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadResidualAnatomy } from "@/lib/analytics/residualAnatomy.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { BUCKET_KEY, bandName, count, pct, phaseName, sportName } from "@/components/charts/answerMath";
import { Depth, PageContents } from "@/components/charts/PageDepth";
import { ErrorShares } from "@/components/analytics/residual-anatomy/ErrorShares";
import { ExpectedError } from "@/components/analytics/residual-anatomy/ExpectedError";
import { loadStateReliability } from "@/lib/analytics/stateReliability.server";
import "./residual-anatomy.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/residual-anatomy/", {
  title: "Residual anatomy",
  description: "Where in-game win forecasts missed in MLB and international soccer, by phase of the game and by the probability the model gave.",
});

export default function ResidualAnatomyPage() {
  const data = loadResidualAnatomy();
  const largest = data.sports.flatMap(({ sport, segments, rankings, nFiles, nRecords, nSkipped }) => {
    const top = rankings.byVolume[0];
    const total = segments.reduce((sum, segment) => sum + segment.totalAbsResidualMass, 0);
    const rows = segments.reduce((sum, segment) => sum + segment.n, 0);
    return top && total && rows ? [{ sport, top, share: top.totalAbsResidualMass / total, rowShare: top.n / rows, nFiles, rows: (nRecords ?? 0) - (nSkipped ?? 0) }] : [];
  });
  const states = loadStateReliability();
  const cell = (sport: string, time: string, band: string) =>
    states.find((item) => item.sport === sport)?.rows.find((row) => row.source === "model" && row.timeBucket === time && row.probabilityBucket === band);
  const soccerMid = cell("soccer_intl", "45-60", "0-.2");
  const soccerLate = cell("soccer_intl", "75-90+", "0-.2");
  const mlbLate = cell("mlb", "late(inn7+)", ".2-.4");
  const soccerGames = data.sports.find((item) => item.sport === "soccer_intl")?.nFiles;
  return <div className="ra-page">
    <p className="ra-kicker">Calibration / Where the misses are</p>
    <h1>Where the in-game forecast error sits.</h1>
    <PageAnswer
      question="In which moments of a game do the forecast errors add up?"
      answer={<>{largest.map(({ sport, top, share, rowShare }) => `${sportName(sport)}: ${phaseName(top.timeBucket)}, when the model said ${bandName(top.probBucket)}. That cell holds ${pct(share, 0)} of the total error and ${pct(rowShare, 0)} of the forecasts.`).join(" ")}</>}
      sample={<>{largest.map(({ sport, rows, nFiles }) => `${sportName(sport)} ${count(rows)} forecasts from ${count(nFiles)} games`).join("; ")}. No interval is published for these cells.</>}
      notShown={<>Whether an error could have been avoided. A correct 50% forecast still misses by 0.5 every time. There is also no market comparison on this page.</>}
    />
    <PageContents items={[["phase-share-h", "Error by phase"], ["band-share-h", "Error by forecast"], ["expected-error-h", "A right forecast misses too"], ["ra-explanation-title", "Error is not miscalibration"], ["ra-grid-h", "Every cell"]]} />
    <ErrorShares data={data} />
    <ExpectedError />
    <p className="ra-intro">These grids show where our in-game win forecasts missed, by stage of the game (rows) and by the probability the model gave (columns). The error of one forecast is the distance between that probability and the result: 1 if the forecast outcome happened, 0 if it did not, and 0.5 for a drawn soccer match. Switch between the number of forecasts, the average error and the total error. A cell can have a large total simply because it holds many forecasts.</p>
    <section className="ra-explanation" aria-labelledby="ra-explanation-title">
      <h2 id="ra-explanation-title">A large error does not mean a badly calibrated forecast</h2>
      <p>A forecast near 50% misses by about half on every single game, even when such forecasts come true half the time. The total error also grows with the number of forecasts in a cell. The grids record how much error there was. They do not show how much of it could be corrected, or its cause.</p>
      {soccerMid && soccerLate && mlbLate ? <p>Some cells are still poorly calibrated. In international soccer, {phaseName(soccerMid.timeBucket)}, the model forecasts below 20% averaged {pct(soccerMid.meanP)} and the average result was {pct(soccerMid.meanY)} over {count(soccerMid.n)} rows; in {phaseName(soccerLate.timeBucket)} they averaged {pct(soccerLate.meanP)} against {pct(soccerLate.meanY)} over {count(soccerLate.n)} rows. A drawn match counts as half in those averages, so they are not the share of rows won. MLB has smaller gaps: in {phaseName(mlbLate.timeBucket)}, forecasts of {bandName(mlbLate.probabilityBucket)} averaged {pct(mlbLate.meanP)} and the event happened in {pct(mlbLate.meanY)} of {count(mlbLate.n)} rows. Rows from one game share one result, and the soccer corpus has only {count(soccerGames)} matches, so read these as recorded gaps, not precise rates. The <Link href="/analytics/state-reliability">state reliability page</Link> lists them cell by cell.</p> : null}
      <p>Use the <Link href="/analytics/calibration">calibration reliability view</Link> to compare forecasts with observed frequency across bins, and <Link href="/analytics/score-decomposition">score decomposition</Link> to inspect the published Brier components.</p>
    </section>
    <InspectorReadingTrail id="residual-anatomy" />
    <Depth id="ra-grid-h" title="Every cell"><p>{BUCKET_KEY}</p></Depth>
    <ResidualAnatomy data={data} />
  </div>;
}
