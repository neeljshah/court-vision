import { ForecasterReport } from "./ForecasterReport";
import { loadForecasterArms } from "./forecaster.server";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/forecaster/", {
  title: "The Forecaster",
  description: "How much the game state improves our own NBA and MLB win probabilities. Not a market comparison.",
});

export default function ForecasterPage() {
  return <ForecasterReport data={loadForecasterArms()} />;
}
