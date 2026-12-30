// One long-form explainer (editorial reading column, DESIGN Sec 2). Static
// export: generateStaticParams emits the slugs from explainers.json; an
// unknown slug 404s (dynamicParams=false), matching the terminal's
// evidence/[claim] pattern. body_md is light markdown (paragraphs, one bullet
// block, `code`, **bold**, *italic*) rendered with a small inline parser --
// no markdown dependency, "three" is the only approved add for this product.
//
// Scout questions are DERIVED, not hand-curated: each essay's own "cited"
// list names an ask/<bucket>.json file, and the 3 shown questions are the
// best keyword-scored matches from that bucket in the real ask corpus (with
// any edge/ROI-worded corpus question excluded, per the no-edge rail).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ScoutQuestions } from "@/components/analytics/ScoutQuestions";
import { typeset } from "@/lib/analytics/format";
import { explainerMeta } from "@/lib/seo/families";
import { PaperKeyFigure } from "@/components/analytics/papers/PaperKeyFigure";
import { AtlasFigure } from "./AtlasFigure";
import { renderBody } from "./renderBody";
import "../../papers/papers.css";

// The guides whose subject has a chart in a research paper: guide slug -> paper slug.
const WORKED_FIGURE: Record<string, string> = {
  "what-calibration-means": "calibration-over-time-and-market-type",
  "the-graveyard": "the-graveyard-what-null-results-teach",
  "how-ai-agents-built-this": "how-proposed-signals-survive-testing",
  "how-to-read-a-reliability-diagram": "calibration-reliability-by-sport-and-state",
  "what-a-brier-score-can-and-cannot-tell-you": "brier-decomposition-reliability-resolution",
  "reading-a-score-decomposition-receipt": "what-carries-across-sports",
  "why-repeated-ticks-are-not-repeated-evidence": "repeated-observations-and-effective-support",
  "reading-residual-anatomy-by-state": "where-forecast-errors-live",
  "reading-blowout-timing": "lasting-leads-mlb-soccer",
  "calculation-inputs-how-a-derived-row-is-reproduced": "comebacks-by-deficit-and-time",
  "reading-an-entity-card": "lineups-on-off-and-the-active-missed-proxy",
};

type Essay = {
  slug: string;
  title: string;
  dek: string;
  body_md: string;
  cited: string[];
  as_of?: string;
  inspector?: { href: string; label: string };
  next?: Array<{ href: string; label: string }>;
};
type CorpusEntry = { q: string; bucket?: string };

const EXPLAINERS_PATH = join(
  process.cwd(),
  "public",
  "data",
  "explainers",
  "explainers.json"
);
const CORPUS_PATH = join(process.cwd(), "public", "data", "ask", "corpus.json");
const EDGE_WORDS = /edge|\broi\b|profit|\$/i;
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

function readEssays(): Essay[] {
  const raw = readFileSync(EXPLAINERS_PATH, "utf8");
  return (JSON.parse(raw) as { essays?: Essay[] }).essays || [];
}

function readCorpus(): CorpusEntry[] {
  try {
    const raw = readFileSync(CORPUS_PATH, "utf8");
    return (JSON.parse(raw) as { entries?: CorpusEntry[] }).entries || [];
  } catch {
    return [];
  }
}

// Map this essay's "cited" ask/*.json paths to their corpus bucket names.
function citedBuckets(cited: string[]): Set<string> {
  const out = new Set<string>();
  for (const c of cited) {
    const m = c.match(/ask\/([a-z0-9_-]+)\.json$/i);
    if (m) out.add(m[1].replace(/-/g, "_"));
  }
  return out;
}

function keywordsFor(e: Essay): string[] {
  return `${e.slug} ${e.title}`
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3);
}

function scoutQuestionsFor(e: Essay): string[] {
  const buckets = citedBuckets(e.cited);
  if (buckets.size === 0) return [];
  const candidates = readCorpus().filter(
    (en) =>
      buckets.has((en.bucket || "").replace(/-/g, "_")) && !EDGE_WORDS.test(en.q)
  );
  const kws = keywordsFor(e);
  const scored = candidates.map((en, idx) => {
    const hay = en.q.toLowerCase();
    const score = kws.reduce((n, k) => n + (hay.includes(k) ? 1 : 0), 0);
    return { en, idx, score };
  });
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored.slice(0, 3).map((s) => s.en.q);
}

function publicArtifactHref(cited: string): string | null {
  const artifact = cited.split(" -> ", 1)[0];
  const publicPrefix = "webapp/public/";
  return artifact.startsWith(publicPrefix)
    ? `${BASE_PATH}/${artifact.slice(publicPrefix.length)}`
    : /^(docs|webapp)\//.test(artifact)
      ? `https://github.com/neeljshah/court-vision/blob/master/${artifact}`
      : null;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return readEssays().map((e) => ({ slug: e.slug }));
}

export function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Metadata {
  const essay = readEssays().find((e) => e.slug === params.slug);
  if (!essay) return { title: "Explainer", description: "A long-form CourtVision Analytics explainer." };
  return explainerMeta({ slug: essay.slug, title: essay.title, dek: essay.dek });
}

const h1: CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 500,
  fontSize: "clamp(1.9rem,4vw,2.6rem)",
  lineHeight: 1.1,
  letterSpacing: "-.015em",
  color: "var(--ink)",
  marginTop: 10,
};
const dekStyle: CSSProperties = {
  fontSize: 19,
  lineHeight: 1.5,
  color: "var(--ink-2)",
  marginTop: 16,
};
const backLink: CSSProperties = { fontSize: 13, fontWeight: 600, color: "var(--accent)" };
const sourcesWrap: CSSProperties = {
  marginTop: 48,
  paddingTop: 20,
  borderTop: "1px solid var(--rule)",
};
const sourceItem: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: "11.5px",
  color: "var(--ink-3)",
  wordBreak: "break-all",
  display: "block",
  marginTop: 6,
};
const inspectorWrap: CSSProperties = {
  marginTop: 28,
  padding: "14px 16px",
  borderLeft: "2px solid var(--signal)",
  background: "var(--paper-tint)",
};
const destinationList: CSSProperties = {
  marginTop: 12,
  paddingLeft: 18,
  display: "flex",
  flexDirection: "column",
  gap: 6,
};

export default function ExplainerPage({ params }: { params: { slug: string } }) {
  const essays = readEssays();
  const essay = essays.find((e) => e.slug === params.slug);
  if (!essay) notFound();

  const idx = essays.indexOf(essay);
  const next = essays[(idx + 1) % essays.length];

  return (
    <article className="wrap" style={{ paddingTop: 40, paddingBottom: 64 }}>
      <Link href="/analytics/explainers" style={backLink}>
        &larr; Explainers
      </Link>

      <div style={{ maxWidth: 680 }}>
        <p className="overline" style={{ marginTop: 22 }}>
          Explainer
        </p>
        <h1 style={h1}>{essay.title}</h1>
        <p style={dekStyle}>{typeset(essay.dek)}</p>

        <div>{renderBody(essay.body_md)}</div>

        {WORKED_FIGURE[essay.slug] ? (
          <div data-testid="worked-figure">
            <PaperKeyFigure slug={WORKED_FIGURE[essay.slug]} />
            <p style={{ marginTop: 10 }}>
              <Link href={`/analytics/papers/${WORKED_FIGURE[essay.slug]}/`} style={backLink} prefetch={false}>Read the paper behind this figure</Link>
            </p>
          </div>
        ) : null}

      </div>

      {/* Wider than the reading column: the chart needs room for a name, a track and its values. */}
      {essay.slug === "reading-an-atlas-analysis" ? <AtlasFigure /> : null}

      <div style={{ maxWidth: 680 }}>
        {essay.inspector ? (
          <div style={inspectorWrap}>
            <p className="overline">Inspect the worked example</p>
            <Link href={essay.inspector.href} style={backLink}>
              {essay.inspector.label}
            </Link>
          </div>
        ) : null}

        {essay.next?.length ? (
          <div style={{ marginTop: 32 }}>
            <p className="overline">Where to go next</p>
            <ul style={destinationList}>
              {essay.next.map((destination) => (
                <li key={destination.href}>
                  <Link href={destination.href} style={backLink}>
                    {destination.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div style={sourcesWrap}>
          <p className="overline">Sources</p>
          {/* Some essays hold the placeholder "published snapshot"; print real dates only. */}
          {/^\d{4}-\d{2}-\d{2}$/.test(essay.as_of ?? "") ? (
            <p style={{ fontSize: 13, color: "var(--ink-3)", marginTop: 6 }}>Source data as of {essay.as_of}</p>
          ) : null}
          {essay.cited.map((c) => {
            const href = publicArtifactHref(c);
            return href ? (
              <a key={c} href={href} style={sourceItem}>
                {c}
              </a>
            ) : (
              <span key={c} style={sourceItem}>
                {c}
              </span>
            );
          })}
        </div>

        <ScoutQuestions questions={scoutQuestionsFor(essay)} heading="Ask Scout about this" />

        <p style={{ marginTop: 40, paddingTop: 20, borderTop: "1px solid var(--rule)" }}>
          <span style={{ fontSize: 13, color: "var(--ink-3)" }}>Next explainer</span>
          <br />
          <Link
            href={`/analytics/explainers/${next.slug}`}
            style={{ fontFamily: "var(--font-display)", fontSize: 19, color: "var(--ink)" }}
          >
            {next.title} &rarr;
          </Link>
        </p>
      </div>
    </article>
  );
}
