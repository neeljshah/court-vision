import type { Metadata } from "next";
import Link from "next/link";
import { ObservationDependence } from "@/components/analytics/observation-dependence/ObservationDependence";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { Receipt } from "@/components/analytics/Receipt";
import { buildObservationDependence } from "@/lib/analytics/observationDependence";
import { loadArtifact, type Artifact } from "@/lib/showcase.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { PageContents } from "@/components/charts/PageDepth";
import { IntervalWidths } from "@/components/analytics/observation-dependence/IntervalWidths";
import { count, sportInText, sportName } from "@/components/charts/answerMath";
import { mlbTickShares } from "@/lib/analytics/dataIntegrity";
import "./observation-dependence.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/observation-dependence/", {
  title: "Observation dependence",
  description: "Why thousands of in-game forecasts are worth far fewer than they look: how similar each forecast error is to the one just before it.",
});

type DependenceArtifact = Omit<Artifact, "floors" | "generated_at" | "as_of"> & {
  floors?: { min_rows_per_game?: number; min_residual_variance?: number };
  generated_at?: string | null;
  as_of?: string | null;
};

type Quartiles = Record<string, Partial<Record<"model" | "market", { q25?: number; q75?: number }>>>;

export default function ObservationDependencePage() {
  const data = loadArtifact("residual_autocorrelation") as DependenceArtifact | null;
  const sports = buildObservationDependence(data);
  const floors = data?.floors;
  const quartiles = (data?.sports ?? {}) as Quartiles;
  return <div className="od-page">
    <p className="overline">Measurement / How independent the forecasts are</p>
    <h1>Repeated ticks are not repeated evidence.</h1>
    {!data || !sports.length ? <>
      <InspectorReadingTrail id="observation-dependence" />
      <p className="od-lede">The published residual-autocorrelation exhibit is not available in this build.</p>
      <Link href="/analytics/browse/">Browse published modules</Link>
    </> : <>
    <PageAnswer
      question="Does each extra in-game forecast add new evidence?"
      answer={<>Very little. In the typical game, the error at one tick is almost the same as at the tick before it. The correlation between them (1 means identical movement) has a median of {sports.map(({ sport, sides }) => `${sides.map((side) => `${side.median?.toFixed(2) ?? "not published"} for the ${side.side}`).join(" and ")} in ${sportInText(sport)}`).join(", and ")}.</>}
      sample={<>{sports.map(({ sport, sides }) => {
        const model = sides.find((side) => side.side === "model");
        const q = quartiles[sport]?.model;
        return `${sportName(sport)}: ${count(model?.nGames)} games${q?.q25 != null && q.q75 != null ? `, middle half of the model values ${q.q25.toFixed(2)} to ${q.q75.toFixed(2)}` : ""}`;
      }).join("; ")}. That is the spread between games; no confidence interval is published.</>}
      notShown={<>An exact number of independent observations, or which forecast is better. The safe reading is to count games, not ticks.</>}
    />
    <PageContents items={[["widths-h", "What it does to an interval"], ["od-meaning", "What the measure says"], ...sports.map(({ sport }) => [`od-${sport}`, `${sportName(sport)}, game by game`] as const), ["od-summary-title", "Summary table"]]} />
    <p className="od-lede">During a game the win probability is recorded many times; each recording is a tick. This page measures how similar the forecast error at one tick is to the error at the tick before it, game by game, for our model and for the market price.</p>
    <IntervalWidths />
    <section className="od-explanation" aria-labelledby="od-meaning">
      <h2 id="od-meaning">What the measure says</h2>
      <p>The technical name is lag-1 residual autocorrelation. It compares each forecast error in a game with the one just before it. A value near 1 means neighbouring ticks carry almost the same information: the probability moves slowly while the final result stays fixed.</p>
      <p>The site reports ticks and games because they answer different questions. Ticks describe how often the system was observed; games describe the independent units behind a calibration measurement. This page does not infer an exact effective sample size. See the <Link href="/analytics/findings/effective-sample-size">effective-sample-size finding</Link> and the <Link href="/analytics/calibration">calibration page</Link> for their published context. The effective-sample-size finding still describes the earlier, joined corpus ({count(mlbTickShares.ticksIn)} MLB rows) and is under review, so its figures differ from the ones on this page.</p>
      <p className="od-floors">A game is used only with at least {floors?.min_rows_per_game ?? "the published minimum"} ticks and an error variance of at least {floors?.min_residual_variance ?? "the published minimum"}. Exclusions are shown by side below.</p>
    </section>
    <InspectorReadingTrail id="observation-dependence" />
    <p className="pa-reading">How to read the charts: each dot is one game. The dashed line marks 0.9. Dots crowded near 1 mean the errors barely change from tick to tick. In the table, &quot;low rows&quot; are games with too few ticks and &quot;flat residuals&quot; are games where the error never changed; both are left out.</p>
    <ObservationDependence sports={sports} asOf={data.generated_at || data.as_of || undefined} dateKind={data.generated_at ? "snapshot" : "source"} />
    <div className="od-receipt"><Receipt sourceArtifact="public/data/showcase/residual_autocorrelation.json" asOf={data.generated_at || data.as_of || undefined} dateKind={data.generated_at ? "snapshot" : "source"} label="descriptive_only" verdict="descriptive_only" /></div>
    </>}
  </div>;
}
