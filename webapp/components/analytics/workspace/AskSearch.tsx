"use client";
// Search shell for /analytics/ask/. The page ships without the prepared answers; the first search
// (or a ?q= link) downloads them once, then AskBox takes over and answers from ?q=.
import { useEffect, useRef, useState } from "react";
import { AskBox, type AskTour } from "@/components/analytics/AskBox";
import type { AskEntry } from "@/lib/analytics/askSearch";
import { askCorpusUrl, loadAskCorpus } from "@/lib/analytics/askCorpusClient";
import "./ask-workspace.css";

export function AskSearch({ tours, total }: { tours: AskTour[]; total: number }) {
  const shell = useRef<HTMLDivElement>(null), submitted = useRef(false);
  const [entries, setEntries] = useState<AskEntry[] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const [query, setQuery] = useState("");

  const open = async (question: string) => {
    const next = question.trim();
    if (!next) return;
    setQuery(question);
    setStatus("loading");
    const url = new URL(window.location.href);
    url.searchParams.set("q", next);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    try { setEntries(await loadAskCorpus()); }
    catch { setStatus("failed"); }
  };
  const ask = (question: string) => { submitted.current = true; void open(question); };

  useEffect(() => {
    const prefilled = new URLSearchParams(window.location.search).get("q");
    if (prefilled) void open(prefilled);
    // A ?q= link is read once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (entries && submitted.current) shell.current?.querySelector<HTMLElement>('[aria-label="Scout answer"]')?.focus();
  }, [entries]);

  if (entries) return <div ref={shell}><AskBox entries={entries} tours={tours} /></div>;
  const busy = status === "loading";
  return <div ref={shell} className="ask-shell">
    {/* A plain GET form: a submit before the script has started still arrives as ?q=. */}
    <form role="search" aria-busy={busy} onSubmit={event => { event.preventDefault(); ask(query); }}>
      <input name="q" value={query} onChange={event => setQuery(event.target.value)} onFocus={() => { loadAskCorpus().catch(() => undefined); }}
        placeholder="Search prepared answers" aria-label="Ask Scout a question" aria-describedby="scout-help" enterKeyHint="search" autoComplete="off" />
      <button type="submit" disabled={busy} aria-label="Search Scout's cited answers">Search</button>
    </form>
    <p id="scout-help" role="status">
      {busy ? "Loading the prepared answers..."
        : status === "failed" ? <>The answers could not be loaded. Press Search to try again, or <a href={askCorpusUrl()}>open the file</a>.</>
        : `Press Enter to search ${total.toLocaleString("en-US")} prepared answers. They load with your first search.`}
    </p>
    <section id="scout-suggestions" aria-label="Suggested Scout questions">
      {tours.map(tour => <div key={tour.label}><span className="overline">{tour.label}</span>
        <div className="ask-pills">{tour.questions.map(question => <button key={question} type="button" disabled={busy} onClick={() => ask(question)}>{question}</button>)}</div>
      </div>)}
    </section>
  </div>;
}
