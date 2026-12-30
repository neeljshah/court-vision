// Sample size of every recorded test, by result, on an axis that grows tenfold per step. One dot is
// one test; the upright line is the median. Reads the parsed claim ledger. Server component.
import { Fold, PlainTable } from "@/components/charts/PageDepth";
import { count } from "@/components/charts/answerMath";
import type { ClaimHistoryLedger } from "@/lib/analytics/claimHistory";

const RESULTS = [
  { status: "verified", label: "Held", tone: "held" }, { status: "null", label: "No effect", tone: "failed" },
  { status: "retracted", label: "Withdrawn", tone: "withdrawn" }, { status: "provisional", label: "Not settled", tone: "undecided" },
] as const;
const W = 640, L = 14, R = 14, DOT = 3.2, STEP = 7;

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b), mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Recorded sample sizes per result; a run without a number is counted, not drawn. */
export function sampleSizes(ledger: ClaimHistoryLedger) {
  const runs = ledger.families.flatMap(family => family.history);
  const of = (status: string) => {
    const all = runs.filter(run => run.status === status), values = all.flatMap(run => run.n === null ? [] : [run.n]);
    return { runs: all.length, values, median: median(values) };
  };
  return { runs: runs.length, numbered: runs.filter(run => run.n !== null).length, untestable: of("not_testable"), rows: RESULTS.map(result => ({ ...result, ...of(result.status) })) };
}

/** Dots that would cover each other are moved up or down in steps, in order of size. */
export function stackDots(xs: number[]): { x: number; lane: number }[] {
  const placed: { x: number; lane: number }[] = [];
  for (const x of [...xs].sort((a, b) => a - b)) {
    let lane = 0;
    for (let turn = 1; placed.some(dot => dot.lane === lane && x - dot.x < STEP); turn += 1) lane = turn % 2 ? (turn + 1) / 2 : -turn / 2;
    placed.push({ x, lane });
  }
  return placed;
}

export function SampleSizes({ ledger }: { ledger: ClaimHistoryLedger }) {
  const { runs, numbered, untestable, rows } = sampleSizes(ledger);
  const held = rows[0], failed = rows[1], withdrawn = rows[2];
  if (held.median === null || failed.median === null) return null;
  const decades = Math.ceil(Math.log10(Math.max(...rows.flatMap(row => row.values))));
  const x = (n: number) => L + Math.log10(Math.max(1, n)) / decades * (W - L - R);
  let top = 0;
  const strips = rows.filter(row => row.values.length).map(row => {
    const dots = stackDots(row.values.filter(n => n > 0).map(x)), lanes = Math.max(...dots.map(dot => Math.abs(dot.lane)));
    const text = top + 24, middle = text + 14 + lanes * STEP;
    top = middle + lanes * STEP + 14;
    return { ...row, dots, lanes, text, middle };
  });
  const H = top + 34, zeros = untestable.values.filter(n => n === 0).length;
  const ticks = Array.from({ length: decades + 1 }, (_, power) => 10 ** power);
  return <section id="samples" className="lc" aria-labelledby="samples-title">
    <h2 id="samples-title">Were the failed ideas tested on less data?</h2>
    <figure className="lc-side"><h3>{failed.median >= held.median ? "Ideas that failed were not tested on less data" : "Ideas that failed were tested on less data"}: the middle sample was {count(failed.median)}, against {count(held.median)} for ideas that held</h3>
    <div><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Sample size of each recorded test, by result. ${strips.map(row => `${row.label}: ${count(row.values.length)} tests, median ${count(row.median)}`).join(". ")}.`}>
      {ticks.map(tick => <line key={tick} x1={x(tick)} x2={x(tick)} y1={0} y2={top} />)}
      {ticks.map((tick, power) => power % 2 ? <text key={tick} x={x(tick)} y={H - 8} textAnchor="middle">{count(tick)}</text> : null)}
      {strips.map(row => <g key={row.status}>
        <text className="ss-name" x={0} y={row.text}>{row.label}: {count(row.values.length)} tests, middle {count(row.median)}</text>
        {row.dots.map((dot, i) => <circle key={i} className={`ss-${row.tone}`} cx={dot.x.toFixed(1)} cy={row.middle + dot.lane * STEP} r={DOT} />)}
        <line className="ss-median" x1={x(row.median!)} x2={x(row.median!)} y1={row.middle - row.lanes * STEP - 7} y2={row.middle + row.lanes * STEP + 7} />
      </g>)}
    </svg><p className="lc-axis">Sample size of the test (games, pitches, matches or rows). Each grid line is ten times the one before it.</p></div>
    <figcaption>One dot is one recorded test, the dark line is the median, and dots at the same size are set above and below each other. The unit differs from test to test: games, pitches, matches or rows. So read the overlap, not a small difference. {withdrawn.median !== null ? `The ${count(withdrawn.values.length)} withdrawn results had a middle sample of ${count(withdrawn.median)}. ` : ""}Not drawn: {count(untestable.runs)} tests that could not be carried out ({count(zeros)} of them have a sample of zero) and {count(runs - numbered)} tests with no recorded sample. {count(runs)} recorded tests in all, repeats included. File: <code>fwd_claim_scoreboard.json</code>.</figcaption>
    <div className="ss-table"><Fold summary="The same numbers in a table">
      <PlainTable title="Sample size by result" head={["Result", "Recorded tests", "With a sample size", "Smallest", "Median", "Largest"]}
        rows={[...rows, { ...untestable, label: "Could not be tested" }].map(row => [row.label, count(row.runs), count(row.values.length), ...(row.values.length ? [count(Math.min(...row.values)), count(row.median), count(Math.max(...row.values))] : ["none", "none", "none"])])} />
    </Fold></div>
    </figure>
  </section>;
}
