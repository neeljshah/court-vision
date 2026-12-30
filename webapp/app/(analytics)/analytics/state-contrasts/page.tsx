import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "@/components/analytics/Receipt";
import { ForecastShift, type ForecastBucket } from "@/components/analytics/state-contrasts/ForecastShift";
import { StateContrasts } from "@/components/analytics/state-contrasts/StateContrasts";
import { inRange, outcomeName, outcomeText, StatePictures, uniqueStates } from "@/components/analytics/state-contrasts/StatePictures";
import { FigureBand, PageContents, points } from "@/components/analytics/novel/RowPlot";
import { snapshot } from "@/lib/analytics/labHelpers";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadStateContrasts } from "@/lib/analytics/stateContrasts.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { bandName, count, pct, phaseName, sportInText, sportName } from "@/components/charts/answerMath";
import "./state-contrasts.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/state-contrasts/", {
  title: "State contrasts",
  description: "Whether the same in-game forecast means the same thing early and late: outcome frequency in neighbouring phases of MLB and international soccer games.",
});

export default function StateContrastsPage() {
  const sports = loadStateContrasts();
  const answers = sports.flatMap(({ sport, contrasts }) => {
    const same = contrasts.filter((row) => row.from.probabilityBand === row.to.probabilityBand);
    const top = [...same].sort((a, b) => Math.abs(b.winprobDelta) - Math.abs(a.winprobDelta))[0];
    return top ? [{ sport, top }] : [];
  });
  const games = snapshot<{ sports: Record<string, { n_games: number }> }>("calibration_stability").sports;
  const asOf = snapshot<{ as_of?: string }>("why_attribution").as_of;
  return <div className="sc-page">
    <p className="overline">Calibration / Phase against phase</p>
    <h1>{sports.length ? "Does the same forecast mean the same thing one phase later?" : "Compare published state buckets."}</h1>
    {!sports.length ? <>
      <InspectorReadingTrail id="state-contrasts" />
      <p className="sc-lede">The published state contrast snapshot is not available in this build.</p>
      <Link href="/analytics/browse/">Browse published modules</Link>
    </> : <>
    <FigureBand items={[...sports.map((sport) => {
      const states = uniqueStates(sport), inside = states.filter(inRange).length;
      return { value: `${inside} of ${states.length}`, text: `${sportInText(sport.sport)} states in which the ${outcomeName(sport.sport)} landed inside the forecast range`, sample: `${count(games[sport.sport]?.n_games)} games, no interval`, date: asOf, share: inside / states.length };
    }), ...answers.map(({ sport, top }) => ({ value: points(top.winprobDelta), text: `largest change for one forecast range (${bandName(top.from.probabilityBand)}) in ${sportInText(sport)}, from ${phaseName(top.from.time)} to ${phaseName(top.to.time)}`,
      sample: `${count(top.from.n)} and ${count(top.to.n)} forecasts, no interval`, date: asOf }))]} />
    <PageAnswer
      question="When the model gives the same range of forecasts one phase later, does the home team do equally well?"
      answer={<>Not in the recorded games. The largest differences: {answers.map(({ sport, top }) => `${sportName(sport)}, forecasts of ${bandName(top.from.probabilityBand)}: ${outcomeText(sport, top.from.meanOutcomeFrequency)} in ${phaseName(top.from.time)} and ${pct(top.to.meanOutcomeFrequency)} in ${phaseName(top.to.time)}`).join("; ")}. The weakest part is the match between forecast and result: {sports.map((sport) => { const states = uniqueStates(sport); return `the ${outcomeName(sport.sport)} landed inside the forecast range in ${states.filter(inRange).length} of ${states.length} ${sportInText(sport.sport)} states`; }).join(" and ")}.</>}
      sample={<>{answers.map(({ sport, top }) => `${sportName(sport)} ${count(top.from.n)} and ${count(top.to.n)} forecasts, out of ${count(games[sport]?.n_games)} games`).join("; ")}. No interval is published, and these are the largest of several differences, so chance is not ruled out.</>}
      notShown={<>How one game moves from phase to phase. The two groups can come from different games. There is no market comparison here.</>}
    />
    <PageContents items={[["every-state", "Outcome against forecast"], ["every-shift", "Phase to phase"], ["forecast-shift", "Forecast against results"], ["explorer", "Compare two phases"]]} />
    <p className="sc-lede">Each state is a phase of the game plus the range the model's forecast fell in, such as innings 1-3 with a forecast of 60 to 80 percent. For two neighbouring phases, this page compares how the team listed as the home team actually did. In MLB that is how often it won. It uses the model's forecasts only and leaves out states with fewer than 30 observations. In international soccer a drawn match counts as half, so those figures are average home results, not shares of matches won.</p>
    <StatePictures sports={sports} games={games} />
    <ForecastShift contrasts={sports.find((sport) => sport.sport === "mlb")?.contrasts ?? []} buckets={snapshot<{ sports: Record<string, { buckets: ForecastBucket[] }> }>("state_conditioned_calibration").sports.mlb?.buckets ?? []} soccerGames={games.soccer_intl?.n_games} />
    <InspectorReadingTrail id="state-contrasts" />
    <div id="explorer"><StateContrasts sports={sports} asOf={asOf} /></div>
    <div className="sc-receipt"><Receipt sourceArtifact="public/data/showcase/why_attribution.json" label="descriptive_only" verdict="descriptive_only" /></div>
    </>}
  </div>;
}
