"use client";
// What the prepared answers cover: a bar per topic, then the answers themselves with source file and
// date. The first view (one answer per topic) is in the page; a chosen topic loads the full file.
import { useRef, useState } from "react";
import type { AskEntry } from "@/lib/analytics/askSearch";
import { answerDate, answerSourceUrl, barScale, plainDates, STATUS_LABEL, type AskCoverage } from "@/lib/analytics/askTopics";
import { askCorpusUrl, loadAskCorpus } from "@/lib/analytics/askCorpusClient";
import { typeset } from "@/lib/analytics/format";
import "./ask-workspace.css";

const PAGE = 12, OPEN_TOPICS = 6;
const n = (value: number) => value.toLocaleString("en-US");

function AnswerCard({ entry, topic }: { entry: AskEntry; topic?: string }) {
  const href = answerSourceUrl(entry.a.source_artifact);
  return <article className="ask-card">
    <p className="ask-card-kind">{topic ? `${topic} / ` : ""}{STATUS_LABEL[entry.a.status]}</p>
    <h3>{entry.q}</h3>
    <p>{plainDates(typeset(entry.a.answer))}</p>
    <footer><span>Source: {href ? <a href={href}>{entry.a.source_artifact}</a> : entry.a.source_artifact}</span><span>{answerDate(entry)}</span></footer>
  </article>;
}

export function AskTopics({ coverage }: { coverage: AskCoverage }) {
  const { topics, total, statuses, undated } = coverage;
  const list = useRef<HTMLHeadingElement>(null);
  const [topicKey, setTopicKey] = useState("");
  const [entries, setEntries] = useState<AskEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(PAGE);
  if (!topics.length) return null;
  const largest = topics.reduce((best, topic) => topic.count > best.count ? topic : best);
  const bars = barScale(topics.map(item => item.count));
  const topic = topics.find(item => item.key === topicKey);
  const rows = topic && entries ? entries.filter(entry => entry.bucket === topic.key) : [];
  const choose = async (key: string) => {
    setTopicKey(key); setShown(PAGE); setFailed(false);
    requestAnimationFrame(() => list.current?.focus());
    if (!key) return;
    try { setEntries(await loadAskCorpus()); } catch { setFailed(true); }
  };
  return <section className="ask-topics" id="topics" aria-labelledby="ask-topics-title">
    <h2 id="ask-topics-title">{largest.label} make up {n(largest.count)} of the {n(total)} answers</h2>
    <p className="ask-note">Each bar is the number of prepared answers on one topic, starting at 0. Choose a topic to read all of its answers.</p>
    <div className="ask-bars" role="group" aria-label="Prepared answers by topic">
      {topics.map(item => <button key={item.key} type="button" aria-pressed={item.key === topicKey} onClick={() => void choose(item.key)}>
        <span>{item.label}</span><i aria-hidden="true"><b className={item.count === bars.cutAt ? "is-cut" : undefined} style={{ width: `${bars.width(item.count)}%` }} /></i><strong>{n(item.count)}</strong>
      </button>)}
    </div>
    {bars.cutAt ? <p className="ask-note">The bar with two gaps is cut short. On the scale of the other bars it would be about {bars.times.toFixed(0)} times as long.</p> : null}
    <p className="ask-note">{n(statuses.ok)} answers quote a file. {n(statuses.no_data)} say that there is no data, and {n(statuses.refused)} decline because the question asks for advice. {n(undated)} have a source that records no date, and their cards say so. Player and team profiles repeat one sentence form, so the total is not a count of separate findings.</p>
    <h2 id="answers" ref={list} tabIndex={-1}>{topic ? `${topic.label}: ${n(topic.count)} answers` : "One answer from each topic"}</h2>
    {topic ? <p className="ask-note" role="status">
      {failed ? <>The answers could not be loaded. <a href={askCorpusUrl()}>Open the file</a> or choose the topic again.</>
        : entries ? `Showing ${n(Math.min(shown, rows.length))} of ${n(rows.length)}.` : "Loading the prepared answers..."}{" "}
      <button type="button" className="ask-back" onClick={() => void choose("")}>Back to one per topic</button>
    </p> : <p className="ask-note">Shown word for word, except that a time stamp is cut to its date. All {n(total)} are also in <a href={askCorpusUrl()}>one JSON file</a>, which needs no script to open.</p>}
    <div className="ask-cards">
      {topic ? rows.slice(0, shown).map(entry => <AnswerCard key={`${entry.q}|${entry.a.explore_path || entry.a.source_artifact}`} entry={entry} />)
        : topics.slice(0, OPEN_TOPICS).map(item => <AnswerCard key={item.key} entry={item.sample} topic={item.label} />)}
    </div>
    {!topic && topics.length > OPEN_TOPICS ? <details className="ask-rest"><summary>Show one answer from each of the other {topics.length - OPEN_TOPICS} topics</summary>
      <div className="ask-cards">{topics.slice(OPEN_TOPICS).map(item => <AnswerCard key={item.key} entry={item.sample} topic={item.label} />)}</div>
    </details> : null}
    {shown < rows.length ? <button type="button" className="ask-more" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, rows.length - shown)} more</button> : null}
  </section>;
}
