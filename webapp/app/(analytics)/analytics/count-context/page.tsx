import type { Metadata } from "next";
import { CountContext } from "@/components/analytics/count-context/CountContext";
import { CountGrid } from "@/components/analytics/count-context/CountGrid";
import { CountPictures } from "@/components/analytics/count-context/CountPictures";
import { PitchMixComparison } from "@/components/analytics/count-context/PitchMixComparison";
import { ExactCountExplorer } from "@/components/analytics/count-context/ExactCountExplorer";
import { FigureBand, PageContents } from "@/components/analytics/novel/RowPlot";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadCountContext, loadExactCountContext } from "@/lib/analytics/countContext.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { count, pct } from "@/components/charts/answerMath";
import { pitchName } from "@/components/analytics/pitchLabels";
import "./count-context.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/count-context/", {
  title: "Count context",
  description: "Compare MLB pitch profiles by exact ball-strike count, then inspect count-class pitch mixes and outcome proxies.",
});

export default function CountContextPage() {
  const data = loadCountContext();
  const exact = loadExactCountContext();
  const zones = exact.rows.filter((row) => row.inZoneRate !== null).sort((a, b) => a.inZoneRate! - b.inZoneRate!);
  const low = zones[0];
  const high = zones[zones.length - 1];
  const tops = [...new Set(exact.rows.flatMap((row) => row.topPitchType ? [row.topPitchType] : []))];
  const pitches = exact.rows.reduce((sum, row) => sum + (row.n ?? 0), 0);
  return <div className="cc-page">
    <p className="cc-kicker">MLB / Pitching by the count</p>
    <h1>Pitch profiles for every count.</h1>
    {low && high ? <FigureBand items={[low, high].map((row) => ({ value: pct(row.inZoneRate!), share: row.inZoneRate!, date: data.asOf,
      text: `of pitches were in the strike zone at ${row.id} (balls, then strikes), the ${row === low ? "lowest" : "highest"} share of the ${zones.length} counts`, sample: `${count(row.n)} pitches, 2025 MLB season, no interval` }))} /> : null}
    {low && high ? <PageAnswer
      question="Do pitchers throw differently depending on the count?"
      answer={<>Yes. The share of pitches in the strike zone runs from {pct(low.inZoneRate!)} at {low.id} to {pct(high.inZoneRate!)} at {high.id} (balls first, then strikes).{tops.length === 1 ? ` The ${pitchName(tops[0]).toLowerCase()} is the most common pitch at every count.` : ""}</>}
      sample={<>{count(pitches)} pitches from the 2025 MLB season: {count(low.n)} at {low.id} and {count(high.n)} at {high.id}. No interval is published.</>}
      notShown={<>Why it happens, or a forecast of the next pitch. Pitchers, batters and game situations differ between counts.</>}
    /> : null}
    <p className="cc-intro">Explore pitch selection and recorded outcomes by the balls and strikes before a pitch. Compare individual counts, then inspect broader count classes in the 2025 Statcast data (MLB pitch tracking).</p>
    <PageContents items={[["count-grid", "The count as a grid"], ["all-counts", "All twelve counts"], ["one-more", "One more ball or strike"], ["results", "What happened to the pitch"], ["exact-count", "Compare two counts"], ["pitch-mix", "Pitch mix"], ["count-classes", "Count groups"]]} />
    <CountGrid exact={exact} />
    <CountPictures data={data} exact={exact} />
    <div id="exact-count" className="cc-class-section"><ExactCountExplorer data={exact} /></div>
    <PitchMixComparison data={data} />
    <section id="count-classes" className="cc-class-section" aria-labelledby="cc-classes-heading"><h2 id="cc-classes-heading">The broader count classes</h2><p className="cc-intro">Behind, even and ahead cover every pitch once. Two strikes and three balls overlap those groups, so the five cannot be added up. Each rate prints its own sample.</p><CountContext data={data} /></section>
    <InspectorReadingTrail id="count-context" />
  </div>;
}
