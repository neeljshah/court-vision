import type { Metadata } from "next";
import Link from "next/link";
import "../workspace.css";
import "./compare.css";
import { CompareExperience } from "@/components/analytics/compare/CompareExperience";
import { PairExamples } from "@/components/analytics/compare/PairExamples";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/compare/", {
  title: "Compare profiles",
  description: "Compare two descriptive Atlas profiles in the same published pack. Raw values and within-pack percentiles only; no projection or quality ranking.",
});
export const dynamic = "force-static";

export default function CompareProfilesPage() {
  return <div className="cv-workspace"><div className="cv-workspace-inner compare-page">
    <header className="compare-header"><p className="cv-eyebrow"><span className="cv-square" />Published Atlas</p><h1>Compare profiles</h1><p>Choose two players, teams or pitch types from the same group (a pack) and see their recorded numbers side by side. Each profile shows its own date, which can differ from the date in the site banner. This describes past games. It is not a forecast or a recommendation.</p></header>
    <nav className="compare-onpage" aria-label="On this page">On this page: <a href="#compare-tool">choose a pair</a> <a href="#compare-examples-title">four worked comparisons</a></nav>
    <noscript><p>Choosing a pair needs JavaScript. Four worked pairs are printed below, and every record is on the profile pages.</p></noscript>
    <div id="compare-tool"><CompareExperience /></div>
    <PairExamples />
    <p><Link href="/analytics/players/" prefetch={false}>Browse all players and teams</Link></p>
  </div></div>;
}
