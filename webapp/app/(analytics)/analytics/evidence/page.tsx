import type { Metadata } from "next";
import Link from "next/link";
import { EvidenceGallery } from "@/components/analytics/evidence/EvidenceGallery";
import { PipelineLedger } from "@/components/analytics/evidence/PipelineLedger";
import { PLAIN_DESCRIPTIONS } from "@/components/analytics/evidence/plainDescriptions";
import { evidenceRepositoryUrl, getEvidenceCharts } from "@/lib/analytics/evidenceHub";
import "../workspace.css";
import "./evidence.css";
import { pageMeta } from "@/lib/seo/meta";
import { figure } from "@/lib/canonicalFigures.server";
import { fullLine } from "@/components/analytics/fullLine.server";

export const metadata: Metadata = pageMeta("/analytics/evidence/", {
  title: "Chart gallery",
  description: "Published charts, each linked to its source module and documentation.",
});

export default function EvidencePage() {
  const nbaGames = figure("nba_ml_pregame_vs_close_shin")?.n;
  const charts = getEvidenceCharts().map((chart) => {
    const line = fullLine(chart.id, chart.description), plain = chart.status === "under-review" ? undefined : PLAIN_DESCRIPTIONS[chart.id];
    return { ...chart, description: plain ?? line, ...(plain ? { fileLine: line } : {}) };
  });
  return <div className="cv-workspace evidence-page"><div className="cv-workspace-inner">
    <header className="evidence-hero"><div><p className="cv-eyebrow"><span className="cv-square" />CourtVision evidence</p><h1>Chart gallery</h1><p>The chart images made for the published analysis modules, each with its status, its date when recorded, and a link to the module's public file. Charts drawn directly on other pages, such as the key figure of each paper, are not listed here. No pregame model here scores better than the closing line: NBA moneyline cannot be told apart from it on {nbaGames ?? "an unpublished number of"} games (too few to settle it), and MLB moneyline and soccer over/under 2.5 trail it. The <Link href="/analytics/calibration/">calibration page</Link> shows each result, and the documented limitations remain part of the record.</p><div className="evidence-doc-links"><a href={`${evidenceRepositoryUrl}/blob/master/EVIDENCE.md`} target="_blank" rel="noreferrer">Evidence index: every claim, number and verdict</a><a href={`${evidenceRepositoryUrl}/blob/master/docs/JOB_EVIDENCE_PACKET.md`} target="_blank" rel="noreferrer">Evidence packet</a><a href={`${evidenceRepositoryUrl}/blob/master/docs/PLATFORM.md`} target="_blank" rel="noreferrer">Platform documentation</a><a href={`${evidenceRepositoryUrl}/blob/master/docs/KNOWN_LIMITATIONS.md`} target="_blank" rel="noreferrer">Known limitations</a></div></div>
      <PipelineLedger />
    </header>
    <section className="evidence-flow" aria-labelledby="evidence-flow-title"><div><p className="cv-eyebrow"><span className="cv-square" />Architecture narrative</p><h2 id="evidence-flow-title">How data becomes a published chart</h2></div><ol><li><strong>Documented input</strong><span>Public sports data enters the research pipeline. The earlier basketball video pipeline, which read NBA broadcast footage, has been paused since 2026-09-17.</span></li><li><strong>Documented processing</strong><span>Each analysis script reads that data, applies its stated minimum samples, and writes one dated result file.</span></li><li><strong>Published evidence</strong><span>The gallery below lists the chart images made for those analysis modules. A chart under correction shows its data and the reason instead of the picture.</span></li></ol></section>
    <EvidenceGallery charts={charts} />
  </div></div>;
}
