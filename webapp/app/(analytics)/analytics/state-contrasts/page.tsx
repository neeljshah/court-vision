import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "@/components/analytics/Receipt";
import { StateContrasts } from "@/components/analytics/state-contrasts/StateContrasts";
import { snapshot } from "@/lib/analytics/labHelpers";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadStateContrasts } from "@/lib/analytics/stateContrasts.server";
import "./state-contrasts.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/state-contrasts/", {
  title: "State contrasts",
  description: "Published differences in outcome frequency between adjacent time-bucket populations.",
});

export default function StateContrastsPage() {
  const sports = loadStateContrasts();
  return <div className="sc-page">
    <p className="overline">Calibration / State contrasts</p>
    <h1>{sports.length ? "Compare adjacent state buckets." : "Compare published state buckets."}</h1>
    {!sports.length ? <>
      <InspectorReadingTrail id="state-contrasts" />
      <p className="sc-lede">The published state contrast snapshot is not available in this build.</p>
      <Link href="/analytics/browse/">Browse published modules</Link>
    </> : <>
    <p className="sc-lede">Each state is a phase of the game plus the range the model's forecast fell in, such as innings 1-3 with a forecast of 60 to 80 percent. For two neighbouring phases, this page compares how often the forecast outcome actually happened. It uses the model's forecasts only and leaves out states with fewer than 30 observations. In international soccer a drawn match counts as half, so those frequencies are average results, not shares of matches won.</p>
    <InspectorReadingTrail id="state-contrasts" />
    <StateContrasts sports={sports} asOf={snapshot<{ as_of?: string }>("why_attribution").as_of} />
    <div className="sc-receipt"><Receipt sourceArtifact="public/data/showcase/why_attribution.json" label="descriptive_only" verdict="descriptive_only" /></div>
    </>}
  </div>;
}
