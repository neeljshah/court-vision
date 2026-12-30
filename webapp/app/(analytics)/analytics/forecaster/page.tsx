import { ForecasterReport } from "./ForecasterReport";
import { loadForecasterArms, loadRerun } from "./forecaster.server";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/forecaster/", {
  title: "In-game forecast against pregame forecast",
  description: "How much the game state improves our own NBA and MLB win probabilities. Not a market comparison.",
});

export default function ForecasterPage() {
  return <ForecasterReport data={loadForecasterArms()} rerun={loadRerun()} />;
}
