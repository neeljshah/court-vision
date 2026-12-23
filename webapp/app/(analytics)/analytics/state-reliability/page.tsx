import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "@/components/analytics/Receipt";
import { StateReliability } from "@/components/analytics/state-reliability/StateReliability";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadStateReliability } from "@/lib/analytics/stateReliability.server";
import "./state-reliability.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/state-reliability/", {
  title: "State reliability",
  description: "Inspect published state-conditioned calibration rows and source-specific support by sport.",
});

export default function StateReliabilityPage() {
  const sports = loadStateReliability();
  const artifactDate = sports[0]?.artifactDate;
  return <div className="sr-page">
    <p className="sr-kicker">Measurement / State-conditioned reliability</p>
    <h1>Where calibration changes during the game.</h1>
    <p className="sr-lede">Calibration can differ between early and late game states. This view groups published forecasts by both game phase and probability band. The market rows use the market price recorded for the same games. Weighted by the number of observations, the model's calibration error is larger than the market's in both sports. Each source is grouped by its own probability, so a model cell and a market cell with the same label can hold different moments. In international soccer a drawn match counts as half in the observed frequency.</p>
    <p className="sr-lede">For aggregate reliability bins and bootstrap intervals, see <Link href="/analytics/calibration">Calibration reliability</Link>. Those bins summarize a different published grouping.</p>
    <p className="sr-artifact-date">Artifact date: {artifactDate || "date not published"}</p>
    <InspectorReadingTrail id="state-reliability" />
    <StateReliability sports={sports} />
    <div className="sr-receipt"><Receipt sourceArtifact="public/data/showcase/state_conditioned_calibration.json" label="descriptive_only" verdict="descriptive_only" /></div>
  </div>;
}
