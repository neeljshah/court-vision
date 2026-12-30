import type { Metadata } from "next";
import PapersIndex from "@/components/analytics/papers/PapersIndex";
import { loadPapers } from "@/lib/analytics/papers.server";
import { toPaperCard } from "@/lib/analytics/papers";
import { PAPER_OPENINGS } from "@/components/analytics/papers/paperOpenings";
import { keyFigure } from "@/components/analytics/papers/PaperKeyFigure";
import { mergedEvidence } from "@/components/analytics/papers/PaperArticle";
import { WorkingPapers } from "@/components/analytics/papers/WorkingPapers";
import { loadWorkingPapers } from "@/lib/analytics/workingPapers.server";
import "./papers.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/papers/", {
  title: "Research papers",
  description: "Method notes on forecast reliability and game context. Each one names the file behind its numbers and what the measurement does not show.",
});

export default function PapersIndexPage() {
  // Cards, not full papers: PapersIndex is a client component, so its props are
  // serialised into the exported HTML twice; the full bodies were 676 KB of it.
  // The card prints what the paper found, in one sentence, instead of an abstract cut at 220 characters,
  // and the sample behind its key figure, read from the data file.
  return <>
    <PapersIndex papers={loadPapers().map((paper) => ({ ...toPaperCard(paper), artifacts: mergedEvidence(paper).length })).map((card) => ({ ...card, abstract: PAPER_OPENINGS[card.slug]?.found ?? card.abstract, sample: keyFigure(card.slug)?.sample }))} />
    <WorkingPapers papers={loadWorkingPapers()} />
  </>;
}
