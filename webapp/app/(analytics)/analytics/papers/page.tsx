import type { Metadata } from "next";
import Link from "next/link";
import PapersIndex from "@/components/analytics/papers/PapersIndex";
import { loadPapers } from "@/lib/analytics/papers.server";
import { toPaperCard } from "@/lib/analytics/papers";
import { PAPER_OPENINGS } from "@/components/analytics/papers/paperOpenings";
import { keyFigure, PaperKeyFigure } from "@/components/analytics/papers/PaperKeyFigure";
import { paperCardBars } from "@/components/analytics/papers/paperCardBars";
import { mergedEvidence } from "@/components/analytics/papers/PaperArticle";
import { WorkingPapers } from "@/components/analytics/papers/WorkingPapers";
import { loadWorkingPapers } from "@/lib/analytics/workingPapers.server";
import "./papers.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/papers/", {
  title: "Research papers",
  description: "Method notes on forecast reliability and game context. Each one names the file behind its numbers and what the measurement does not show.",
});

const PICTURED = "calibration-reliability-by-sport-and-state";

export default function PapersIndexPage() {
  // Cards, not full papers: PapersIndex is a client component, so its props are
  // serialised into the exported HTML twice; the full bodies were 676 KB of it.
  // The card prints what the paper found, in one sentence, instead of an abstract cut at 220 characters,
  // and the sample behind its key figure, read from the data file.
  return <>
    <PapersIndex picture={<div style={{ maxWidth: 860 }}>
      <PaperKeyFigure slug={PICTURED} />
      <p className="paper-note"><Link href={`/analytics/papers/${PICTURED}/`} prefetch={false}>Read the paper behind this figure</Link></p>
    </div>} papers={loadPapers().map((paper) => ({ ...toPaperCard(paper), artifacts: mergedEvidence(paper).length })).map((card) => ({ ...card, abstract: PAPER_OPENINGS[card.slug]?.found ?? card.abstract, sample: keyFigure(card.slug)?.sample, figure: paperCardBars(card.slug) }))} />
    <WorkingPapers papers={loadWorkingPapers()} />
  </>;
}
