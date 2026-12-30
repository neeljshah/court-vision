// Explainers index -- method guides (DESIGN Sec 2 editorial
// typography). Reads public/data/explainers/explainers.json at build time; every
// number inside each essay is already verbatim-sourced there (see its own
// generated_note + "cited" list) -- this index only lists them. The one
// picture is drawn from a showcase file and is left out when that file is missing.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo/meta";
import { typeset } from "@/lib/analytics/format";
import { PaperReliabilityCurves, reliabilityCurves } from "@/components/analytics/papers/PaperReliabilityCurves";
import "../papers/papers.css";
import "./explainers.css";

export const metadata: Metadata = pageMeta("/analytics/explainers/", {
  title: "Explainers",
  description: `${readEssays().length} essays on how the possession simulator works, what calibration means, and why rejected ideas are kept on the record.`,
});

type Essay = { slug: string; title: string; dek: string; cited: string[] };

function readEssays(): Essay[] {
  const raw = readFileSync(
    join(process.cwd(), "public", "data", "explainers", "explainers.json"),
    "utf8"
  );
  const parsed = JSON.parse(raw) as { essays?: Essay[] };
  return parsed.essays || [];
}

const h1: CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 500,
  fontSize: "clamp(2rem,4vw,2.75rem)",
  letterSpacing: "-.015em",
  color: "var(--ink)",
  marginTop: 8,
};
const lede: CSSProperties = {
  fontSize: 17,
  lineHeight: 1.65,
  color: "var(--ink-2)",
  maxWidth: 640,
  marginTop: 14,
};
// The order in which to read them. An essay that no group names is listed in the last one.
const GROUPS: { title: string; slugs: string[] }[] = [
  { title: "How the project works", slugs: ["how-a-possession-simulator-thinks", "what-calibration-means", "the-graveyard", "how-ai-agents-built-this", "what-the-ask-ai-can-and-cannot-tell-you"] },
  { title: "Reading a forecast score", slugs: ["how-to-read-a-reliability-diagram", "what-a-brier-score-can-and-cannot-tell-you", "why-repeated-ticks-are-not-repeated-evidence", "reading-a-score-decomposition-receipt", "reading-residual-anatomy-by-state"] },
  { title: "Reading the profile and game pages", slugs: ["reading-an-entity-card", "reading-an-atlas-analysis", "calculation-inputs-how-a-derived-row-is-reproduced", "reading-blowout-timing", "reading-adjacent-state-contrasts"] },
];
const PICTURE = "murphy_decomposition";

export default function ExplainersIndexPage() {
  const essays = readEssays();
  const named = new Set(GROUPS.flatMap((group) => group.slugs));
  const groups = GROUPS.map((group, index) => ({
    title: group.title,
    essays: [...group.slugs.flatMap((slug) => essays.filter((e) => e.slug === slug)), ...(index === GROUPS.length - 1 ? essays.filter((e) => !named.has(e.slug)) : [])],
  }));
  const curves = reliabilityCurves(PICTURE);

  return (
    <div className="wrap" style={{ paddingTop: 48, paddingBottom: 64 }}>
      <p className="overline">Explainers</p>
      <h1 style={h1}>Guides to the methods</h1>
      <p style={lede}>
        {essays.length} essays on how the possession simulator thinks, what calibration actually
        means, why the graveyard of null results is the point, and what the Ask
        AI can and cannot tell you. Every number inside traces back to a committed
        artifact &mdash; see each essay&rsquo;s sources at the bottom of the page.
      </p>

      {curves ? <figure className="explainer-picture" aria-labelledby="explainer-picture-title">
        <h2 id="explainer-picture-title">{curves.spec.title}</h2>
        <p>Many of these essays are about one kind of chart. This is it: how often things happened, against how often the forecast said they would.</p>
        <PaperReliabilityCurves curves={curves} />
        <figcaption>{curves.sample}. Rows from one game are close to copies of each other, so they are fewer independent observations than they look. <Link href="/analytics/explainers/how-to-read-a-reliability-diagram" prefetch={false} data-picture-link>How to read this chart</Link></figcaption>
      </figure> : null}

      {groups.map((group) => (
        <section key={group.title} className="explainer-group" aria-label={group.title}>
          <h2>{group.title}</h2>
          <div className="explainer-cards">
            {group.essays.map((e) => (
              <Link key={e.slug} href={`/analytics/explainers/${e.slug}`} className="explainer-card" data-essay>
                <h3>{e.title}</h3>
                <p>{typeset(e.dek)}</p>
                <small>{e.cited.length} source{e.cited.length === 1 ? "" : "s"} cited</small>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
