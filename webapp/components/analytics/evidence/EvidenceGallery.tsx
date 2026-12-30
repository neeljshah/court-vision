"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Search, X } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import type { EvidenceChart } from "@/lib/analytics/evidenceHub";
import { getPublishedChartPresentation } from "@/lib/analytics/publishedChartPresentation";

/** `fileLine` is the module's own line when the card prints a plainer one. */
type GalleryChart = EvidenceChart & { fileLine?: string };

export interface EvidenceGalleryProps {
  readonly charts: GalleryChart[];
}

/** The chart image with a line of text until it is there: images load late on a slow connection. */
function Thumbnail({ src }: { src: string }) {
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
  // The image can finish before this script runs, so its load event is not enough.
  const check = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete) setState(img.naturalWidth ? "loaded" : "failed");
  }, []);
  return <span className="evidence-frame" data-state={state}>
    {state === "loaded" ? null : <span className="evidence-wait">{state === "failed" ? "The chart image did not load. Its data is linked below." : "Loading chart"}</span>}
    <img ref={check} src={src} alt="" loading="lazy" onLoad={() => setState("loaded")} onError={() => setState("failed")} />
  </span>;
}

function statusLabel(status: EvidenceChart["status"]): string {
  if (status === "partial") return "Partial documentation";
  if (status === "under-review") return "Under review";
  return "Published";
}

function asOfLabel(asOf: string | null): string {
  if (!asOf) return "As-of not stamped";
  const dated = /^\d{4}-\d{2}-\d{2}(?:$|T|\s\d)/.test(asOf);
  return `As of ${dated ? asOf.slice(0, 10) : asOf}`;
}

function normalizeSearch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

interface ChartDialogProps {
  readonly chart: GalleryChart;
}

function ChartDialog({ chart }: ChartDialogProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const presentation = getPublishedChartPresentation(chart.id);
  const action = presentation.approved ? "View chart" : "View data and limitations";
  const note = presentation.approved ? presentation.readingNote : undefined;
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button ref={triggerRef} className="evidence-preview" type="button" aria-label={`${action}: ${chart.title}`}>
          {presentation.approved ? <Thumbnail src={chart.imageSrc} /> : <span className="evidence-data-preview" data-testid="published-data-figure"><strong>{chart.status === "under-review" ? "Under-review data preview" : "Published data figure"}</strong><span>{chart.description}</span></span>}
          <span className="evidence-action">{action}</span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="evidence-dialog-overlay" />
        <Dialog.Content className="cv-workspace evidence-dialog" aria-describedby={`chart-description-${chart.id}${note ? ` chart-note-${chart.id}` : ""}`} onCloseAutoFocus={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}>
          <div className="evidence-dialog-head">
            <div><Dialog.Title>{chart.title}</Dialog.Title><span className={`evidence-status-chip ${chart.status}`}>{statusLabel(chart.status)}</span><p id={`chart-description-${chart.id}`}>{asOfLabel(chart.asOf)}</p></div>
            <Dialog.Close className="evidence-dialog-close" aria-label="Close chart"><X size={19} aria-hidden="true" /></Dialog.Close>
          </div>
          {presentation.approved ? <><img src={chart.imageSrc} alt={chart.description} /><p>{chart.description}</p>{note && <p id={`chart-note-${chart.id}`}>{note}</p>}{chart.fileLine && <p className="evidence-file-line">The file's own line: {chart.fileLine}</p>}</> : <figure className="evidence-data-dialog" data-testid="published-data-figure"><figcaption>{chart.description}</figcaption><p>{presentation.reason}</p></figure>}
          <p><a href={chart.sourceUrl} target="_blank" rel="noreferrer">Source data (JSON)</a></p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function EvidenceGallery({ charts }: EvidenceGalleryProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | EvidenceChart["status"]>("all");
  const results = useMemo(() => charts.filter((chart) => {
    const terms = normalizeSearch(`${chart.title} ${chart.description} ${chart.fileLine ?? ""} ${chart.id}`);
    return (status === "all" || chart.status === status) && terms.includes(normalizeSearch(query));
  }), [charts, query, status]);

  return <section id="published-gallery" className="evidence-gallery-section" aria-labelledby="evidence-gallery-title">
    <div className="evidence-section-heading"><div><p className="cv-eyebrow"><span className="cv-square" />Evidence gallery</p><h2 id="evidence-gallery-title">Evidence charts, linked to their source</h2></div><p>Static artifacts from the public manifest. This page does not report a live backend state.</p></div>
    <div className="evidence-controls">
      <label className="evidence-search"><Search size={17} aria-hidden="true" /><span className="sr-only">Search charts</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search charts and methods" /></label>
      <label className="evidence-status">Documentation status<select value={status} onChange={(event) => setStatus(event.target.value as "all" | EvidenceChart["status"])}><option value="all">All charts</option><option value="published">Published</option><option value="partial">Partial documentation</option><option value="under-review">Under review</option></select></label>
    </div>
    <p className="cv-muted">Published: the source module is not marked partial or under review. Partial documentation: the module marks itself partial, so some inputs or cells are missing. Under review: a result or its input is being corrected.</p>
    <p className="evidence-result-count" role="status">{results.length} chart{results.length === 1 ? "" : "s"} shown</p>
    {results.length ? <div className="evidence-grid">{results.map((chart) => <article className="evidence-card" key={chart.id}>
      <ChartDialog chart={chart} />
      <div className="evidence-card-body"><div className="evidence-card-top"><span className={`evidence-status-chip ${chart.status}`}>{statusLabel(chart.status)}</span><span>{asOfLabel(chart.asOf)}</span></div><h3>{chart.title}</h3><p>{chart.description}</p><div className="evidence-links"><a href={chart.sourceUrl} target="_blank" rel="noreferrer">Source data (JSON)<span className="sr-only"> for {chart.title}</span></a>{chart.evidenceUrl ? <a href={chart.evidenceUrl} target="_blank" rel="noreferrer">Evidence note<span className="sr-only"> for {chart.title}</span></a> : null}</div></div>
    </article>)}</div> : <p className="evidence-empty">No charts match that search. Try a different term or clear the status filter.</p>}
  </section>;
}
