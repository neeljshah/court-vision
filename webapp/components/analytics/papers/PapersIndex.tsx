"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  cardArtifacts, cardMinutes, coversSoccer, excerpt, filterPapers, paperHref, paperKeywords, paperSports, SPORT_LABELS, type PaperListItem,
} from "@/lib/analytics/papers";
import type { PaperCardBars } from "./keyFigureTypes";
import { paperViewSearch, readPaperViewState, type PaperViewState } from "@/lib/analytics/paperViewState";

const START_HERE_SLUGS = [
  "how-to-read-a-courtvision-paper",
  "calibration-reliability-by-sport-and-state",
  "how-proposed-signals-survive-testing",
];

/** Up to four bars of the paper's key figure. Every value is printed, so the drawn bars are hidden from screen readers. */
function CardBars({ figure }: { figure: PaperCardBars }) {
  return (
    <div className="paper-card-fig">
      <p className="paper-card-fig-title">{figure.title}</p>
      <ul>
        {figure.bars.map(bar => (
          <li key={bar.label}>
            <span>{bar.label}</span> <b>{bar.text}</b>
            <i className="paper-card-track" aria-hidden="true">
              <i className="paper-key-bar" data-side={bar.side} style={{ left: `${bar.left}%`, width: `${bar.width}%` }} />
              {figure.zero !== undefined ? <i className="paper-key-zero" style={{ left: `${figure.zero}%` }} /> : null}
            </i>
          </li>
        ))}
      </ul>
      <p className="paper-card-unit">Bars from zero: {figure.unit}.{figure.of ? ` ${figure.bars.length} of ${figure.of} rows; the paper shows all.` : ""}{figure.interval ? " The paper also shows a 95% interval for each bar." : ""}</p>
    </div>
  );
}

// Accepts full papers (tests, live mode) or PaperCard projections (the static page
// passes cards so the serialised props stay small -- see lib/analytics/papers.ts).
// `picture` is drawn on the server and passed in, so its data stays out of this script.
export default function PapersIndex({ papers, picture }: { papers: (PaperListItem & { sample?: string; figure?: PaperCardBars })[]; picture?: ReactNode }) {
  const [viewState, setViewState] = useState<PaperViewState>({ sport: "any", keyword: "any" });
  const [soccerOnly, setSoccerOnly] = useState(false);
  const [ready, setReady] = useState(false);
  const sports = paperSports(papers);
  // Only terms that at least two papers share; a term restored from a link stays selectable.
  const keywords = paperKeywords(papers).filter(item => item === viewState.keyword || papers.filter(paper => paper.keywords.includes(item)).length > 1);
  const visible = filterPapers(papers, viewState.sport, viewState.keyword).filter(paper => !soccerOnly || coversSoccer(paper));
  const startHere = START_HERE_SLUGS.flatMap(slug => {
    const paper = papers.find(entry => entry.slug === slug);
    return paper ? [paper] : [];
  });
  const update = (change: Partial<PaperViewState>, soccer = soccerOnly) => {
    if (!ready) return;
    const next = { ...viewState, ...change };
    setViewState(next);
    setSoccerOnly(soccer);
    const url = new URL(window.location.href);
    url.search = paperViewSearch(url.search, next);
    if (soccer) url.searchParams.set("covers", "soccer");
    else url.searchParams.delete("covers");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  };

  useEffect(() => {
    const restore = () => {
      setViewState(readPaperViewState(window.location.search, papers));
      setSoccerOnly(new URLSearchParams(window.location.search).get("covers") === "soccer");
      setReady(true);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [papers]);

  return (
    <div className="wrap paper-index">
      <header className="paper-index-head">
        <p className="overline">Research papers</p>
        <h1 className="serif">Studies of forecast reliability and game context</h1>
        <p className="paper-sub">
          Each paper states a question, names the committed artifact behind every number, and ends on
          what the measurement does not establish. Calibration and description only.
        </p>
        <nav aria-label="More research" style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px", marginTop: 16 }}>
          <Link href="/analytics/" prefetch={false}>Analytics by question</Link>
          <Link href="/analytics/findings/" prefetch={false}>Findings</Link>
          <Link href="/analytics/browse/" prefetch={false}>Analytics library</Link>
          <Link href="/analytics/players/" prefetch={false}>Players and teams</Link>
          <Link href="/analytics/compare/" prefetch={false}>Compare profiles</Link>
          <Link href="/analytics/lab/" prefetch={false}>Measurement lab</Link>
          <Link href="/analytics/novel/" prefetch={false}>Experimental measurements</Link>
          <Link href="/analytics/the-loop/" prefetch={false}>Research loop</Link>
          <Link href="/graveyard/" prefetch={false}>Rejected ideas</Link>
        </nav>
      </header>

      {papers.length === 0 ? (
        <p className="paper-empty">No papers are published yet. Each one appears here once its JSON passes the paper contract.</p>
      ) : (
        <>
          <section className="paper-start" aria-labelledby="paper-start-heading">
            <div>
              <p className="overline">Start here</p>
              <h2 id="paper-start-heading" className="serif">A short route through the research record</h2>
              <p>Read the paper format first, then the calibration record, then the testing record.</p>
            </div>
            <ol>
              {startHere.map(paper => (
                <li key={paper.slug}>
                  <Link href={paperHref(paper.slug)} prefetch={false}>{paper.title}</Link>
                  <span>{paper.subtitle}</span>
                </li>
              ))}
            </ol>
          </section>
          {picture}
          <div className="paper-filters">
            <div className="paper-chips" role="group" aria-label="Filter by sport">
              <button type="button" disabled={!ready} aria-pressed={viewState.sport === "any"} onClick={() => update({ sport: "any" })}>All sports</button>
              {sports.map(item => (
                <button key={item} type="button" disabled={!ready} aria-pressed={viewState.sport === item} onClick={() => update({ sport: item })}>
                  {SPORT_LABELS[item]}
                </button>
              ))}
              <button type="button" disabled={!ready} aria-pressed={soccerOnly} onClick={() => update({}, !soccerOnly)}>Covers soccer</button>
            </div>
            <div className="paper-filter-controls">
              <label className="paper-keyword">
                <span>Keyword</span>
                <select disabled={!ready} value={viewState.keyword} onChange={event => update({ keyword: event.target.value })}>
                  <option value="any">All keywords</option>
                  {keywords.map(item => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <button className="paper-reset" type="button" disabled={!ready} onClick={() => update({ sport: "any", keyword: "any" }, false)}>Reset filters</button>
            </div>
          </div>

          <p className="mono paper-count" role="status">
            {visible.length} of {papers.length} {papers.length === 1 ? "paper" : "papers"}
          </p>

          {visible.length === 0 ? (
            <p className="paper-empty">No paper matches these filters.</p>
          ) : (
            <div className="paper-cards">
              {visible.map(paper => (
                <Link key={paper.slug} href={paperHref(paper.slug)} className="paper-card" prefetch={false}>
                  <span className="mono paper-card-meta">
                    {paper.date}{paper.revised ? `, revised ${paper.revised}` : ""} &middot; {SPORT_LABELS[paper.sport]} &middot; {cardMinutes(paper)} min &middot;{" "}
                    {cardArtifacts(paper)} {cardArtifacts(paper) === 1 ? "artifact" : "artifacts"}
                  </span>
                  <h2 className="serif">{paper.title}</h2>
                  <p className="paper-card-sub">{paper.subtitle}</p>
                  <p className="paper-card-abstract">{excerpt(paper.abstract)}</p>
                  {paper.figure ? <CardBars figure={paper.figure} /> : null}
                  {paper.sample ? <p className="paper-card-sample">Sample: {paper.sample}</p> : null}
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
