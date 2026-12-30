// /analytics/ -- the index of every analytics page, grouped by the question it answers.
// The list is static. The two blocks from StartHere read their counts from published files.
// page.test.tsx fails when a fixed page in this folder is missing here.
import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo/meta";
import { RejectedStrip, StartFindings } from "@/components/analytics/StartHere";

export const metadata: Metadata = pageMeta("/analytics/", {
  title: "Analytics by question",
  description: "A guide to the analytics pages: forecast scores against the market, findings, rejected ideas, papers, player cards and measurement tools.",
});

const TESTED = "What was tested, and what failed?";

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
  { title: TESTED, pages: [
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
    ["/analytics/blowout-timing/", "When a margin held", "When MLB and international soccer games reached a margin for good."],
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

export default function AnalyticsIndexPage() {
  return (
    <div className="wrap" style={{ paddingTop: 40, paddingBottom: 56 }}>
      <h1 className="serif" style={{ fontWeight: 500, fontSize: "clamp(2rem,4vw,2.75rem)", lineHeight: 1.1 }}>Analytics by question</h1>
      <p style={{ maxWidth: 680, marginTop: 12, fontSize: 17, lineHeight: 1.6, color: "var(--ink-2)" }}>
        These pages show how the forecasts scored, what was tested and rejected, and the measurements behind both.
        They are dated snapshots, not live data.
      </p>
      <StartFindings />
      {GROUPS.map((g) => (
        <section key={g.title} style={{ marginTop: 32 }}>
          <h2 className="serif" style={{ fontWeight: 500, fontSize: 24 }}>{g.title}</h2>
          {g.title === TESTED ? <RejectedStrip /> : null}
          <ul style={{ listStyle: "none", margin: "10px 0 0", padding: 0, display: "grid", gap: "12px 28px", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
            {g.pages.map(([href, label, note]) => (
              <li key={href} style={{ borderTop: "1px solid var(--rule)", paddingTop: 10 }}>
                <Link href={href} prefetch={false} style={{ fontWeight: 600 }}>{label}</Link>
                <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "var(--ink-2)" }}>{note}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
