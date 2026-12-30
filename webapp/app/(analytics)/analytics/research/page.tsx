// /analytics/research/ -- the front page of the research analyses. Build-time server component; the
// list and its figures are components/analytics/library/ResearchIndex.tsx.
import type { Metadata } from "next";
import Link from "next/link";
import { ResearchIndex } from "@/components/analytics/library/ResearchIndex";
import { getResearchAnalyses } from "@/lib/analytics/researchData";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/research/", {
  title: "Research analyses by sport",
  description: "Every derived analysis of published NBA, MLB, soccer and tennis measurements, by sport, with its number of rows and its date.",
});

/** The category of the analyses that are simulated scenarios, not records of games. */
const SIMULATED = "Counterfactual context";

export default function ResearchIndexPage() {
  const analyses = getResearchAnalyses();
  const simulated = analyses.filter(analysis => analysis.category === SIMULATED).length;
  return (
    <div className="wrap" style={{ paddingTop: 40, paddingBottom: 56 }}>
      <h1 className="serif an-title">Research analyses</h1>
      <p className="an-lede an-lede-top">
        {analyses.length.toLocaleString("en-US")} small analyses that I derived from the published files. Each has its own page with the formula,
        a chart or a table, and the source. Most describe past games.{simulated ? <> Simulated scenarios, not past games, are in the category &ldquo;{SIMULATED}&rdquo;: {simulated} of the {analyses.length}.</> : null} None
        is a forecast of a coming game.
      </p>
      <ResearchIndex analyses={analyses} />
      <p className="an-lede" style={{ marginTop: 40 }}>To sort and plot the measurements themselves, open the <Link href="/analytics/lab/" prefetch={false}>measurement lab</Link>.</p>
    </div>
  );
}
