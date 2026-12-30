// /analytics/ -- the index of every analytics page, grouped by the question it answers.
// The list is static. The results band (IndexResults), the three findings (StartHere) and the counts on
// the cards are read from published files at build time.
// page.test.tsx fails when a fixed page in this folder is missing here.
import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo/meta";
import { FINDING_SPECS } from "@/components/analytics/findings/findingSpecs";
import { IndexResults } from "@/components/analytics/IndexResults";
import { StartFindings } from "@/components/analytics/StartHere";
import { loadPapers } from "@/lib/analytics/papers.server";
import { loadArtifact } from "@/lib/showcase.server";

export const metadata: Metadata = pageMeta("/analytics/", {
  title: "Analytics by question",
  description: "A guide to the analytics pages: forecast scores against the market, findings, rejected ideas, papers, player cards and measurement tools.",
});

const GROUPS: Array<{ title: string; pages: Array<[href: string, label: string, note: string]> }> = [
  { title: "How good are the forecasts?", pages: [
    ["/analytics/calibration/", "Calibration against the market", "Scores beside the market price, with sample sizes and intervals. Start here."],
    ["/analytics/state-reliability/", "Reliability by game state", "The same check, split by game phase."],
    ["/analytics/forecaster/", "In-game against pregame", "Our in-game forecast against our own pregame forecast, not the market."],
    ["/analytics/score-decomposition/", "Score decomposition", "The Brier score taken apart into its published components."],
    ["/analytics/residual-anatomy/", "Where the errors sit", "Forecast errors by time and probability."],
    ["/analytics/cross-sport-comparability/", "Comparing sports", "Which sports share a reliability measure, and why the others need separate comparisons."],
    ["/analytics/observation-dependence/", "Repeated observations", "How closely one forecast error follows the previous error in the same game."],
  ] },
  { title: "What was tested, and what failed?", pages: [
    ["/graveyard/", "Rejected ideas", "Ideas tested, with the ones that failed. None of the candidate signal classes has shipped."],
    ["/analytics/the-loop/", "How an idea is tested", "The research loop, and each recorded verdict."],
    ["/evidence/retractions/", "Retraction record", "Figures withdrawn, and the wording that replaced them."],
    ["/analytics/findings/", "Findings", "Short exhibits, each tied to its source file."],
    ["/analytics/novel/", "Experimental measures", "Proposed measures, with their results, intervals and declared limits."],
  ] },
  { title: "How was it measured?", pages: [
    ["/analytics/papers/", "Research papers", "Method notes that name the file behind each number."],
    ["/analytics/explainers/", "Explainers", "Essays on the simulator, calibration and null results."],
  ] },
  { title: "What changes during a game?", pages: [
    ["/analytics/state-contrasts/", "Neighboring game phases", "How average outcomes differ for similar model forecasts in adjacent game phases."],
    ["/analytics/blowout-timing/", "When a margin held", "When MLB and international soccer games reached a margin for good, and how often an NBA lead held."],
    ["/analytics/count-context/", "MLB pitches by count", "Pitch selection and recorded outcomes for each ball-strike count."],
    ["/analytics/pitch-sequencing/", "MLB pitch sequences", "Which pitch types followed each other in the same plate appearance."],
  ] },
  { title: "Where can I look something up?", pages: [
    ["/analytics/players/", "Players and teams", "Descriptive cards for basketball, baseball, soccer and tennis."],
    ["/analytics/compare/", "Compare two profiles", "Two cards from the same pack, side by side."],
    ["/analytics/lab/", "Measurement lab", "Sortable tables and scatter plots of the published measurements."],
    ["/analytics/evidence/", "Chart gallery", "Published charts, each linked to its source."],
    ["/analytics/browse/", "Library", "Search every module and derived analysis."],
    ["/analytics/ask/", "Ask Scout", "Search prepared answers. Nothing is generated."],
  ] },
];

const slug = (title: string) => title.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

const PACKS = ["nba", "nba_teams", "mlb_batters", "mlb_pitch", "soccer", "tennis"];

/** How much a page holds, counted from its own files; a card without a count shows none. */
function holdings(): Record<string, string> {
  const measures = loadArtifact("novel_stats_index")?.n_stats;
  const cards = PACKS.reduce((sum, id) => sum + Number(loadArtifact(`atlas_${id}_manifest`)?.n_entries ?? 0), 0);
  return {
    "/analytics/papers/": `${loadPapers().length} papers`,
    "/analytics/findings/": `${Object.keys(FINDING_SPECS).length} findings`,
    ...(cards ? { "/analytics/players/": `${cards.toLocaleString("en-US")} player, team and pitch cards` } : {}),
    ...(typeof measures === "number" ? { "/analytics/novel/": `${measures} measures` } : {}),
  };
}

export default function AnalyticsIndexPage() {
  const holds = holdings();
  return (
    <div className="wrap" style={{ paddingTop: 40, paddingBottom: 56 }}>
      <h1 className="serif an-title">Analytics by question</h1>
      <p className="an-lede an-lede-top">
        No model here scored better than the closing price. These pages show by how much, what else was tested and
        rejected, and the measurements behind both. They are dated snapshots, not live data.
      </p>
      <nav aria-label="On this page" className="an-toc">
        <a href="#results">The results</a>
        <a href="#start">Three findings</a>
        {GROUPS.map((g) => <a key={g.title} href={`#${slug(g.title)}`}>{g.title}</a>)}
      </nav>
      <IndexResults />
      <StartFindings />
      <div data-testid="index-sections">
        {GROUPS.map((g) => (
          <section key={g.title} id={slug(g.title)} aria-labelledby={`${slug(g.title)}-h`} className="an-section">
            <h2 id={`${slug(g.title)}-h`}>{g.title}</h2>
            <ul className="an-cards">
              {g.pages.map(([href, label, note]) => (
                <li key={href} className="an-card">
                  <Link href={href} prefetch={false}>{label}</Link>
                  <p>{note}</p>
                  {holds[href] ? <p className="an-meta">{holds[href]}</p> : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
