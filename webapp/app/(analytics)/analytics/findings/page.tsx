// Findings index -- the hub for the honesty exhibits. Each findings page is a
// first-class editorial surface (retraction, effective sample size, verdict
// flips, MLB descriptive leaderboards); this list keeps every one reachable
// from the footer "Findings" link instead of leaving them as orphan URLs.
// Server component, static export, no client JS, ASCII only.
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { findingsIndex } from "@/lib/analytics/findingsIndex";
import { pageMeta } from "@/lib/seo/meta";
import { findingHref } from "@/lib/analytics/findingHref";
import { EXPLORATORY_NOTE } from "@/components/analytics/findings/FindingTemplate";
import { FINDING_SPECS } from "@/components/analytics/findings/findingSpecs";
import { FINDING_NUMBERS } from "@/components/analytics/findings/findingNumbers";
import { loadArtifact } from "@/lib/showcase.server";
import { ModuleChart } from "@/components/analytics/modules/ModuleChart";
import "./findings.css";
import integrity from "@/public/data/audits/mlb-ingame-integrity.json";

export const metadata: Metadata = pageMeta("/analytics/findings/", {
  title: "Findings: short exhibits and failed tests",
  description:
    "Dated exhibits from NBA, MLB, soccer and tennis data: numbers taken apart, tests that failed, and tables with their limits stated.",
});

const SPORT: Record<string, string> = { all: "Cross-sport", nba: "NBA", mlb: "MLB", soccer: "Soccer", tennis: "Tennis" };

const h1: CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 500,
  fontSize: "clamp(2rem,4vw,2.75rem)",
  lineHeight: 1.08,
  letterSpacing: "-.015em",
  color: "var(--ink)",
  marginTop: 8,
};
const lede: CSSProperties = {
  fontSize: 18,
  lineHeight: 1.6,
  color: "var(--ink-2)",
  maxWidth: 720,
  marginTop: 16,
};
const card: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  padding: "20px 22px",
  background: "var(--paper-raised)",
  border: "1px solid var(--rule)",
  borderRadius: "var(--radius-card)",
  boxShadow: "var(--shadow-card)",
};

// Findings with their own page here; the retraction entry links to /evidence/retractions/ and is not counted.
const pageCount = findingsIndex.filter((f) => findingHref(f.slug) === `/analytics/findings/${f.slug}/`).length;

const groups = Object.keys(SPORT)
  .map((sport) => ({ sport, items: findingsIndex.filter((f) => f.sport === sport) }))
  .filter((g) => g.items.length);

export default function FindingsIndexPage() {
  return (
    <div className="wrap" style={{ paddingTop: 48, paddingBottom: 64 }}>
      <p className="overline">Findings</p>
      <h1 style={h1}>Findings and revisions</h1>
      <p style={lede}>
        {pageCount} findings document how measurements hold up under review. Some take apart a number we
        published, some report a test that failed, and some are descriptive tables with their limits stated.
        The Retractions card opens the retraction record, which is kept with the evidence pages.
      </p>
      <p style={lede} data-role="exploratory">{EXPLORATORY_NOTE}</p>

      <nav aria-label="Findings by sport" style={{ display: "flex", flexWrap: "wrap", gap: "4px 20px", marginTop: 20 }}>
        {groups.map((g) => <a key={g.sport} href={`#${g.sport}`} style={{ padding: "10px 0" }}>{SPORT[g.sport] ?? g.sport} ({g.items.length})</a>)}
      </nav>

      <ModuleChart id="murphy_decomposition" artifact={loadArtifact("murphy_decomposition")} />
      <p style={{ fontSize: 14 }}><Link href={findingHref("reliability")} prefetch={false}>The finding behind this chart</Link></p>

      {groups.map((g) => (
        <section key={g.sport} id={g.sport} aria-labelledby={`${g.sport}-h`} style={{ marginTop: 36, scrollMarginTop: 76 }}>
          <h2 id={`${g.sport}-h`} className="serif" style={{ fontSize: 25, fontWeight: 500, color: "var(--ink)" }}>{SPORT[g.sport] ?? g.sport}</h2>
          <div className="finding-cards">
            {g.items.map((f) => {
              const spec = FINDING_SPECS[f.slug];
              // the join-integrity file is an audit record, not a showcase file
              const artifact = spec && (f.slug === "ingame-join-integrity" ? integrity : loadArtifact(spec.artifactId));
              const review = integrity.derived_artifacts_under_review.find((entry) => f.artifactIds.includes(entry.artifact));
              return (
                // prefetch={false}: static export has no RSC prefetch payload, so the
                // default hover/viewport prefetch only 404s -- disable it on these cards.
                <Link key={f.slug} href={findingHref(f.slug)} style={card} prefetch={false}>
                  <h3 className="serif" style={{ fontWeight: 500, fontSize: 21, color: "var(--ink)", marginBottom: 8 }}>{f.title}</h3>
                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: "var(--ink-2)" }}>{spec?.claim ?? f.dek}</p>
                  {artifact ? <p data-role="numbers" style={{ marginTop: 10, paddingLeft: 12, borderLeft: "2px solid var(--accent)", fontSize: 14.5, lineHeight: 1.55, color: "var(--ink)" }}>{FINDING_NUMBERS[f.slug]?.(artifact)}</p> : null}
                  {spec ? <p style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.5, color: "var(--ink-3)" }}>Limit: {spec.limit}</p> : null}
                  {review ? <p style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.5, color: "var(--ink)" }}><strong>Under review.</strong> {review.note}</p> : null}
                  {artifact ? <p style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.5, color: "var(--ink-2)" }}>Sample: {spec.n(artifact)}</p> : null}
                  <p className="mono" style={{ marginTop: "auto", paddingTop: 12, fontSize: 12, color: "var(--ink-3)" }}>
                    {f.asOf ? `as of ${f.asOf.slice(0, 10)}` : "date not published"} / {SPORT[f.sport] ?? f.sport}
                  </p>
                  <p className="mono" style={{ marginTop: 4, fontSize: 12, color: "var(--ink-3)", overflowWrap: "anywhere" }}>{f.artifactStatus}</p>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
