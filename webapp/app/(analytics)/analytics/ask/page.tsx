// Public Scout retrieval with a separately documented local MCP integration.
import type { Metadata } from "next";
import Link from "next/link";
import type { AskTour } from "@/components/analytics/AskBox";
import { AskSearch } from "@/components/analytics/workspace/AskSearch";
import { AskCoverageBars } from "@/components/analytics/workspace/AskCoverageBars";
import { AskStressTest, loadStressTest } from "@/components/analytics/workspace/AskStressTest";
import { AskTopics } from "@/components/analytics/workspace/AskTopics";
import type { AskEntry } from "@/lib/analytics/askSearch";
import { askCorpusUrl } from "@/lib/analytics/askCorpusClient";
import { askCoverage } from "@/lib/analytics/askTopics";
import { loadScoutCorpus } from "@/lib/analytics/scoutCorpus.server";
import "../workspace.css";
import styles from "./ask.module.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/ask/", {
  title: "Ask Scout",
  description: "Search CourtVision's prepared answers about player profiles, metrics, and research results. Every answer is quoted with its source; nothing is generated.",
});
// Starter questions, quoted from the prepared answers; one that is no longer there is dropped.
const TOURS: AskTour[] = [
  { label: "Calibration & the market", questions: ["How does forecast calibration compare with the closing reference?", "Do you publish your failed hypotheses?"] },
  { label: "Players & teams", questions: ["What kind of player is Nikola Jokic, statistically?", "What can you show me about soccer?", "What is the football tracking work?"] },
  { label: "How the system works", questions: ["How does this system grade itself?", "Do you cover the NFL?"] },
];
function buildTours(entries: AskEntry[]): AskTour[] {
  const published = new Set(entries.map(entry => entry.q));
  return TOURS.map(tour => ({ ...tour, questions: tour.questions.filter(question => published.has(question)) })).filter(tour => tour.questions.length > 0);
}
const MCP_CONFIG = `{
  "mcpServers": {
    "courtvision": {
      "command": "python",
      "args": ["-m", "scripts.platformkit.mcp_server.server"],
      "cwd": "<REPO_ROOT>",
      "env": { "PYTHONPATH": "." }
    }
  }
}`;
const DOC = "https://github.com/neeljshah/court-vision/blob/master/docs/MCP_QUICKSTART.md";
const SPORT_TAGS = new Set(["mlb", "nba", "soccer", "tennis"]);

function countSports(entries: AskEntry[]): number {
  return new Set(entries.flatMap((entry) => entry.tags).map((tag) => tag.toLowerCase().trim()).filter((tag) => SPORT_TAGS.has(tag))).size;
}

export default function AskPage() {
  const entries = loadScoutCorpus();
  const coverage = askCoverage(entries);
  const sportCount = countSports(entries);
  return <div className="cv-workspace"><div className={`cv-workspace-inner ${styles.page}`}>
    <header className="cv-masthead"><div>
      <p className="cv-eyebrow"><span className="cv-square" /> Search over prepared answers / Published evidence</p>
      <h1>Search the prepared answers</h1>
      <p>Type a question and Ask Scout finds the closest answer already written, with its source and date where there is one. No model runs, nothing is generated and nothing is live. If there is no prepared answer, it says so.</p>
    </div></header>
    <div className={styles.coverage} role="group" aria-label="Search coverage">
      <span><b>{entries.length.toLocaleString("en-US")}</b> searchable entries</span>
      <span><b>{sportCount}</b> sports</span><span>Historical snapshots</span><span>Search runs in your browser</span>
    </div>
    <nav className={styles.contents} aria-label="On this page"><a href="#search">Search</a><a href="#topics">Answers by topic</a><a href="#answers">Read the answers</a><a href="#sources">How old they are</a><a href="#stress">A test of the answer engine</a><a href="#scout-next">Look closer</a><a href="#connect">Connect from Claude</a></nav>
    <noscript><p className={styles.noscript}>The search needs JavaScript. Without it, read one answer per topic below, or open <a href={askCorpusUrl()}>all {entries.length.toLocaleString("en-US")} answers as one JSON file</a>.</p></noscript>
    <div id="search"><AskSearch tours={buildTours(entries)} total={entries.length} /></div>
    <p className={styles.noscript}><b>Known fault, not yet rerun:</b> read every answer about the pregame soccer over/under 2.5 result as provisional. In that run a forecast could use results of matches played earlier on the same day. The answers that quote the result say so. <a href="https://github.com/neeljshah/court-vision#results">The note beside the result</a></p>
    <AskTopics coverage={coverage} />
    <AskCoverageBars coverage={coverage} />
    <AskStressTest test={loadStressTest()} />
    <section className={styles.next} aria-labelledby="scout-next">
      <h2 id="scout-next">Look closer</h2>
      <div className={styles.tierGrid}>
        <Link href="/analytics/compare/"><span>01 / Compare</span><h3>Put two profiles side by side</h3><p>Compare reported metrics and available percentiles within the same population.</p></Link>
        <Link href="/analytics/lab/"><span>02 / Measure</span><h3>Explore a measurement</h3><p>Change metrics, inspect individual observations, and download the rows behind a chart.</p></Link>
        <Link href="/analytics/evidence/"><span>03 / Inspect</span><h3>Open the chart gallery</h3><p>Explore published visualizations alongside their methods and source artifacts.</p></Link>
      </div>
    </section>
    <details id="connect" className={styles.connect}>
      <summary>Developer integration: how the CourtVision MCP server connects (private distribution)</summary>
      <div className={styles.connectBody}>
        <div><p className="cv-eyebrow">Documented integration / Requires private access</p>
          <h2>Use CourtVision tools from Claude.</h2>
          <p>The repository documents a set of typed MCP tools for scouting, comparisons, matchup previews, and source receipts. Tool availability depends on the artifacts in the installed copy. Missing data returns an explicit status.</p>
          <p>The server is not in the public repository. It ships with the private distribution, and reviewers can request read access. With that copy installed:</p><ol><li>Follow the Python setup in the quickstart.</li><li>Replace <code>&lt;REPO_ROOT&gt;</code> with that copy's absolute path in the Desktop configuration.</li><li>Restart Claude and verify the tool connection.</li></ol>
          <p>This public page searches committed snapshots. It does not connect to your Claude session or run the MCP backend. A hosted connector requires a separately available endpoint.</p>
          <a href={DOC} target="_blank" rel="noopener noreferrer">Read the full MCP quickstart on GitHub</a>
        </div><pre>{MCP_CONFIG}</pre>
      </div>
    </details>
  </div></div>;
}
