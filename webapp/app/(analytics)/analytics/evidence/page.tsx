import type { Metadata } from "next";
import Link from "next/link";
import { EvidenceGallery } from "@/components/analytics/evidence/EvidenceGallery";
import { PipelineLedger } from "@/components/analytics/evidence/PipelineLedger";
import { evidenceRepositoryUrl, getEvidenceCharts } from "@/lib/analytics/evidenceHub";
import "../workspace.css";
import "./evidence.css";
import { pageMeta } from "@/lib/seo/meta";
import { fullLine } from "@/components/analytics/fullLine.server";

export const metadata: Metadata = pageMeta("/analytics/evidence/", {
  title: "Chart gallery",
  description: "Published charts, each linked to its source module and documentation.",
});

export default function EvidencePage() {
  const charts = getEvidenceCharts().map((chart) => ({ ...chart, description: fullLine(chart.id, chart.description) }));
  return <div className="cv-workspace evidence-page"><div className="cv-workspace-inner">
    <header className="evidence-hero"><div><p className="cv-eyebrow"><span className="cv-square" />CourtVision evidence</p><h1>Chart gallery</h1><p>Browse the public chart artifacts first, then follow their source modules and documentation in the public repository. No pregame model here scores better than the closing line: NBA moneyline cannot be told apart from it on 372 games (underpowered), and MLB moneyline and soccer over/under 2.5 trail it. The <Link href="/analytics/calibration/">calibration page</Link> shows each result, and the documented limitations remain part of the record.</p><div className="evidence-doc-links"><a href={`${evidenceRepositoryUrl}/blob/master/EVIDENCE.md`} target="_blank" rel="noreferrer">Evidence index: every claim, number and verdict</a><a href={`${evidenceRepositoryUrl}/blob/master/docs/JOB_EVIDENCE_PACKET.md`} target="_blank" rel="noreferrer">Evidence packet</a><a href={`${evidenceRepositoryUrl}/blob/master/docs/PLATFORM.md`} target="_blank" rel="noreferrer">Platform documentation</a><a href={`${evidenceRepositoryUrl}/blob/master/docs/KNOWN_LIMITATIONS.md`} target="_blank" rel="noreferrer">Known limitations</a></div></div>
      <PipelineLedger />
    </header>
    <section className="evidence-flow" aria-labelledby="evidence-flow-title"><div><p className="cv-eyebrow"><span className="cv-square" />Architecture narrative</p><h2 id="evidence-flow-title">How data becomes a published chart</h2></div><ol><li><strong>Documented input</strong><span>Public sports data enters the research pipeline. The basketball video pipeline, which read NBA broadcast footage, has been paused since 2026-09-17.</span></li><li><strong>Documented processing</strong><span>Tracking, feature work, validation, and calibration produce dated research artifacts under recorded constraints.</span></li><li><strong>Published evidence</strong><span>This gallery exposes the chart artifacts that were staged for the public site, with links back to their modules.</span></li></ol></section>
    <EvidenceGallery charts={charts} />
  </div></div>;
}
