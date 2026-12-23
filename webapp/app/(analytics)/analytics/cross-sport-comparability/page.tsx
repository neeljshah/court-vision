import type { Metadata } from "next";
import { CrossSportComparability } from "@/components/analytics/cross-sport-comparability/CrossSportComparability";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { loadCrossSportComparability } from "@/lib/analytics/crossSportComparability.server";
import "./cross-sport-comparability.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/cross-sport-comparability/", {
  title: "Cross-sport comparability",
  description: "Published decisions about which cross-sport reliability measurements share a valid axis.",
});

export default function CrossSportComparabilityPage() {
  const data = loadCrossSportComparability();
  return <div className="csc-page"><p className="csc-kicker">Calibration / comparability gate</p><h1>Which calibration scores can be compared across sports?</h1><p className="csc-intro">Reliability measures how far forecast probabilities sit from how often the outcome actually happened, averaged over groups of similar forecasts. Here only the MLB and international soccer in-game win forecasts publish it for both the model and the market. The MLB totals, NBA and tennis results use different measurements, so this page lists them separately and says why.</p><InspectorReadingTrail id="cross-sport-comparability" /><CrossSportComparability data={data} /></div>;
}
