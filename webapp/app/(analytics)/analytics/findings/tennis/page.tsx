// Tennis: grain limit + null myths + confirmed altitude/travel -- a curated
// findings exhibit, sibling to findings/verdict-flips and
// findings/effective-sample-size (same loadArtifact idiom, CSSProperties style
// objects, verdict-token coloring, confounds list, Receipt). Server component,
// static export, no client JS -- reads the staged exhibit at build time and
// renders every number verbatim, never recomputed.
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { loadArtifact, type Artifact } from "@/lib/showcase.server";
import { Receipt } from "@/components/analytics/Receipt";
import { findingMetadata } from "@/lib/seo/findings.server";

import { FindingTableRegion } from "@/components/analytics/findings/FindingTableRegion";

import { FindingUnavailable } from "@/components/analytics/findings/FindingUnavailable";
import { FindingTemplate } from "@/components/analytics/findings/FindingTemplate";

export const metadata: Metadata = findingMetadata("tennis");

type Claim = {
  hypothesis: string;
  verdict: string;
  n: number;
  effect: number;
  corpus: string;
  reading: string;
};
type Story = { key: string; title: string; summary: string; claims: Claim[] };
type TennisGrainAndMyths = Artifact & {
  headline?: string;
  method?: string;
  stories?: Story[];
  confounds?: string[];
};

// Lightly humanize a hypothesis slug for prose -- underscores to spaces, first
// letter capitalized. Never touches the words, so meaning can't drift.
function humanize(slug: string): string {
  const s = slug.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
// CONFIRMED_LOCAL / REPLICATED get the accent tone; NULL_LOCAL (and anything
// else) stays muted -- null is a neutral, first-class result, never red.
function verdictColor(v: string): string {
  const t = v.toUpperCase();
  return t.includes("CONFIRMED") || t.includes("REPLICATED") ? "var(--accent)" : "var(--ink-3)";
}

const h1: CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 500, fontSize: "clamp(2rem,4vw,2.75rem)", lineHeight: 1.08, letterSpacing: "-.015em", color: "var(--ink)", marginTop: 8 };
const lede: CSSProperties = { fontSize: 18, lineHeight: 1.6, color: "var(--ink-2)", maxWidth: 700, marginTop: 16 };
const h2: CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 500, fontSize: 22, color: "var(--ink)", marginTop: 0 };
const section: CSSProperties = { marginTop: 36, maxWidth: 760 };
const callout: CSSProperties = { marginTop: 16, padding: "14px 18px", background: "var(--paper-tint)", borderLeft: "2px solid var(--rule-strong)", borderRadius: "var(--radius-card)", maxWidth: 700, fontSize: 14, color: "var(--ink-2)", lineHeight: 1.6 };
const th: CSSProperties = { textAlign: "left", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--ink-3)", padding: "8px 14px", borderBottom: "1px solid var(--rule-strong)", whiteSpace: "nowrap" };
const td: CSSProperties = { fontSize: 14.5, color: "var(--ink)", padding: "12px 14px", borderBottom: "1px solid var(--rule)", verticalAlign: "top" };
const gloss: CSSProperties = { display: "block", fontSize: 12.5, color: "var(--ink-3)", marginTop: 3, whiteSpace: "normal" };

export default function TennisFindingsPage() {
  const data = loadArtifact("tennis_grain_and_myths") as TennisGrainAndMyths | null;

  if (!data || !data.stories?.length) {
    return (
      <div className="wrap" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <p className="overline">Findings / Tennis</p>
        <h1 style={h1}>Tennis: where momentum lives, and where it doesn&rsquo;t</h1>
        <FindingUnavailable artifactId="tennis_grain_and_myths" />
      </div>
    );
  }

  const { headline, method, stories, confounds, source_artifact, generated_at } = data;

  // Story 1's framing callout is built from its own claims, never hardcoded:
  // the point-grain claim is the CONFIRMED_LOCAL one; the game-grain claim is
  // the base post-break-hold NULL_LOCAL one (not a split-half variant).
  const momentumStory = stories[0];
  const pointClaim = momentumStory?.claims.find((c) => c.verdict.toUpperCase().includes("CONFIRMED"));
  const gameClaim = momentumStory?.claims.find(
    (c) => c.verdict.toUpperCase().includes("NULL") && !c.hypothesis.includes("split")
  );

  return (
    <FindingTemplate slug="tennis" artifact={data}>
      <p style={lede}>{headline}</p>
      {method ? <p style={{ ...lede, fontSize: 15, marginTop: 12 }}>{method}</p> : null}
      <p style={{ ...lede, fontSize: 15, marginTop: 12 }}>Each effect is in its own unit, so rows cannot be compared by size.</p>

      {stories.map((story, si) => (
        <div key={story.key} style={section}>
          <h2 className="serif" style={h2}>{story.title}</h2>
          <p style={{ ...lede, fontSize: 15, marginTop: 10, maxWidth: "none" }}>{story.summary}</p>

          <FindingTableRegion label={`${story.title} measurements`} style={{ marginTop: 16, overflowX: "auto" }}>
            <table className="tnum" style={{ borderCollapse: "collapse", width: "100%", minWidth: 620 }}>
              <thead>
                <tr>
                  <th scope="col" style={th}>Claim</th>
                  <th scope="col" style={th}>Verdict</th>
                  <th scope="col" style={th}>n</th>
                  <th scope="col" style={th}>Effect</th>
                  <th scope="col" style={th}>Corpus</th>
                </tr>
              </thead>
              <tbody>
                {story.claims.map((c) => (
                  <tr key={c.hypothesis}>
                    <th scope="row" style={{ ...td, fontWeight: 600, whiteSpace: "normal" }}>
                      {humanize(c.hypothesis)}
                      <span style={gloss}>{c.reading}</span>
                    </th>
                    <td style={td} className="mono">
                      <span style={{ color: verdictColor(c.verdict), fontWeight: 600 }}>{c.verdict.replace("NULL_LOCAL", "NULL")}</span>
                    </td>
                    <td style={td}>{c.n.toLocaleString()}</td>
                    <td style={td}>{c.effect}</td>
                    <td style={{ ...td, color: "var(--ink-3)" }}>{c.corpus}</td>
                  </tr>
                ))}
              </tbody>
            </table></FindingTableRegion>

          {si === 0 && pointClaim && gameClaim ? (
            <p style={callout}>
              <strong style={{ color: "var(--ink)" }}>How to read this &mdash; </strong>
              the raw point-to-point gap is positive but not adjusted for server strength ({pointClaim.verdict.replace("NULL_LOCAL", "NULL")} on n=
              {pointClaim.n.toLocaleString()}). It goes null when you zoom out to the
              game grain (post-break hold rate, {gameClaim.verdict.replace("NULL_LOCAL", "NULL")} on n=
              {gameClaim.n.toLocaleString()}). Same idea, different grain, opposite verdict.
            </p>
          ) : null}
        </div>
      ))}

      {confounds?.length ? (
        <ul style={{ ...lede, fontSize: 14, color: "var(--ink-3)", marginTop: 32, paddingLeft: 18, maxWidth: 700 }}>
          {confounds.map((c, i) => (
            <li key={i} style={{ marginTop: i === 0 ? 0 : 6 }}>{c}</li>
          ))}
        </ul>
      ) : null}

      <div style={{ marginTop: 20 }}>
        <Receipt sourceArtifact={source_artifact || ""} asOf={generated_at || undefined} dateKind="snapshot" label="descriptive_only" verdict="descriptive_only" />
      </div>

      <p style={{ ...lede, marginTop: 32 }}>
        CONFIRMED here means an effect passed a local test on past data; no forecast
        is scored. Nulls are published
        with equal weight: a myth that fails to show an effect is as valid a
        result as one that confirms.
      </p>
    </FindingTemplate>
  );
}
