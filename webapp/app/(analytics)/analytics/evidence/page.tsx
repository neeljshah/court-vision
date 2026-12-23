import type { Metadata } from "next";
import Link from "next/link";
import { EvidenceGallery } from "@/components/analytics/evidence/EvidenceGallery";
import { PipelineLedger } from "@/components/analytics/evidence/PipelineLedger";
import { evidenceRepositoryUrl, getEvidenceCharts } from "@/lib/analytics/evidenceHub";
import "../workspace.css";
import "./evidence.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/evidence/", {
  title: "Evidence & Platform",
  description: "A source-linked gallery of CourtVision's published visual evidence and documented platform architecture.",
});

export default function EvidencePage() {
  const charts = getEvidenceCharts();
  return <div className="cv-workspace evidence-page"><div className="cv-workspace-inner">
    <header className="evidence-hero"><div><p className="cv-eyebrow"><span className="cv-square" />CourtVision evidence</p><h1>Measurement, documentation, and the work behind them.</h1><p>Browse the public chart artifacts first, then follow their source modules and documentation in the public repository. No pregame model here scores better than the closing line: NBA moneyline cannot be told apart from it on 372 games (underpowered), and MLB moneyline and soccer over/under 2.5 trail it. The <Link href="/analytics/calibration/">calibration page</Link> shows each result, and the documented limitations remain part of the record.</p><div className="evidence-doc-links"><a href={`${evidenceRepositoryUrl}/blob/master/EVIDENCE.md`} target="_blank" rel="noreferrer">Evidence index: every claim, number and verdict</a><a href={`${evidenceRepositoryUrl}/blob/master/docs/JOB_EVIDENCE_PACKET.md`} target="_blank" rel="noreferrer">Evidence packet</a><a href={`${evidenceRepositoryUrl}/blob/master/docs/PLATFORM.md`} target="_blank" rel="noreferrer">Platform documentation</a><a href={`${evidenceRepositoryUrl}/blob/master/docs/KNOWN_LIMITATIONS.md`} target="_blank" rel="noreferrer">Known limitations</a></div></div>
      <PipelineLedger />
    </header>
    <section className="evidence-flow" aria-labelledby="evidence-flow-title"><div><p className="cv-eyebrow"><span className="cv-square" />Architecture narrative</p><h2 id="evidence-flow-title">How data becomes a published chart</h2></div><ol><li><strong>Documented input</strong><span>Public sports data enters the research pipeline. The basketball video pipeline, which read NBA broadcast footage, has been paused since 2026-09-17.</span></li><li><strong>Documented processing</strong><span>Tracking, feature work, validation, and calibration produce dated research artifacts under recorded constraints.</span></li><li><strong>Published evidence</strong><span>This gallery exposes the chart artifacts that were staged for the public site, with links back to their modules.</span></li></ol></section>
    <section className="evidence-capabilities" aria-labelledby="capability-map-title"><div><p className="cv-eyebrow"><span className="cv-square" />Capability map</p><h2 id="capability-map-title">What is published, documented, and proposed</h2></div><div className="evidence-capability-grid"><article><span className="evidence-state published">Published</span><h3>Measurement workspace</h3><p>Current public page built from staged chart artifacts and a static site manifest.</p></article><article><span className="evidence-state documented">Documented</span><h3>CV and research pipeline</h3><p>Repository architecture and limitations are documented in the linked public records.</p></article><article><span className="evidence-state proposed">Proposed</span><h3>Hosted live backend</h3><p>Not represented here as an operating public service or live-status claim.</p></article><article><span className="evidence-state proposed">Proposed</span><h3>Validated new analytics</h3><p>Future analytics require their own published evidence before they appear in this gallery.</p></article></div></section>
    <EvidenceGallery charts={charts} />
  </div></div>;
}
