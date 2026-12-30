// What the project's private answer engine did with a fixed set of test questions, by sport.
// Server component; every figure is read from qa_coverage_stats.json at build time.
import { Fold, PlainTable } from "@/components/charts/PageDepth";
import { loadArtifact } from "@/lib/showcase.server";
import "./ask-workspace.css";

const OUTCOMES = [
  { key: "ok", label: "answered" }, { key: "no_data", label: "no data" }, { key: "ambiguous", label: "unclear" },
  { key: "refused", label: "refused" }, { key: "not_supported", label: "not supported" },
] as const;
type Outcome = (typeof OUTCOMES)[number]["key"];
type Tally = Record<Outcome, number>;
export type StressTest = {
  as_of: string; n_rows: number; n_expects_answer_true: number; n_expects_answer_true_ok: number;
  status_totals_all_rows: Tally; per_sport: Record<string, Tally & { n: number }>;
  per_category_by_volume: { category: string; n: number; ok: number }[];
};
const SPORT: Record<string, string> = { nba: "NBA", mlb: "MLB", wnba: "WNBA", soccer: "Soccer", tennis: "Tennis" };
const n = (value: number) => value.toLocaleString("en-US");
const share = (part: number, total: number) => `${(part / total * 100).toFixed(1)}%`;

export function loadStressTest(): StressTest | null {
  return (loadArtifact("qa_coverage_stats")?.coverage_stress as StressTest | undefined) ?? null;
}

export function AskStressTest({ test }: { test: StressTest | null }) {
  if (!test) return null;
  const wanted = test.n_expects_answer_true, got = test.n_expects_answer_true_ok, day = test.as_of.slice(0, 10);
  const unwanted = test.n_rows - wanted, unwantedOk = test.status_totals_all_rows.ok - got;
  const sports = Object.entries(test.per_sport).map(([id, row]) => ({ id, name: SPORT[id] ?? id, ...row })).sort((a, b) => b.n - a.n);
  const advantage = test.per_category_by_volume.find(row => row.category === "edge_language");
  return <section className="ask-topics" id="stress" aria-labelledby="ask-stress-title">
    <h2 id="ask-stress-title">What did the answer engine do with {n(test.n_rows)} test questions?</h2>
    <p className="ask-note">This tested the project&apos;s private answer engine on {day}, not the search box on this page. An answer counts as given, not as checked.</p>
    <figure className="ask-split-panel ask-stress" aria-labelledby="ask-stress-chart">
      <h3 id="ask-stress-chart">{n(got)} of the {n(wanted)} questions that should have had an answer got one ({share(got, wanted)})</h3>
      <ul className="ask-stress-key">{OUTCOMES.map(outcome => <li key={outcome.key}><i aria-hidden="true" className={`st-${outcome.key}`} />{outcome.label}</li>)}</ul>
      <ul className="ask-stress-rows">{sports.map(sport => <li key={sport.id} data-sport={sport.id}>
        <p><strong>{sport.name}</strong> <span>{n(sport.n)} questions</span></p>
        <div aria-hidden="true">{OUTCOMES.filter(outcome => sport[outcome.key] > 0).map(outcome => <i key={outcome.key} className={`st-${outcome.key}`} style={{ flexGrow: sport[outcome.key] }} />)}</div>
        <p className="ask-stress-counts">{OUTCOMES.map(outcome => `${n(sport[outcome.key])} ${outcome.label}`).join(", ")}</p>
      </li>)}</ul>
      <p className="ask-note">Bar length: share of the sport&apos;s own questions, from 0% to 100%.</p>
      <figcaption className="ask-note">All {n(test.n_rows)} questions are in the bars, also the {n(unwanted)} that the test did not expect to be answered. So a bar is not the share of good answers.
        {unwantedOk > 0 ? ` ${n(unwantedOk)} of those ${n(unwanted)} were answered all the same, and the file does not say whether that was right.` : ""}
        {advantage ? ` ${n(advantage.ok)} of the ${n(advantage.n)} questions that asked how to gain on the market got an answer.` : ""} File: qa_coverage_stats.json.</figcaption>
      <Fold summary="The same numbers in a table">
        <PlainTable title="Test questions by sport and outcome" head={["Sport", "Questions", ...OUTCOMES.map(outcome => outcome.label)]}
          rows={sports.map(sport => [sport.name, n(sport.n), ...OUTCOMES.map(outcome => n(sport[outcome.key]))])} />
      </Fold>
    </figure>
  </section>;
}
