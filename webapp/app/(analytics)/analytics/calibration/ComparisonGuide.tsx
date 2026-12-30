// ComparisonGuide -- three short aids under the verdict table: the verdict words in plain English,
// which parts of the page compare with a market, and whether each sample was large enough to tell.
// Figures come from docs/evidence/CANONICAL_FIGURES.json (n, gap, mde) through verdictRows.
import Link from "next/link";
import { VerdictLabel, VERDICT_MEANING, type PacketVerdict } from "@/components/evidence";
import { plainVerdict, SPORT } from "@/components/analytics/calibration/CalibrationVerdictTable";
import { count } from "@/components/charts/answerMath";
import type { CanonicalFigure } from "@/lib/canonicalFigures.server";

const signed = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(4)}`;

export function VerdictWords({ rows }: { rows: CanonicalFigure[] }) {
  const words = [...new Set(rows.map((row) => row.verdict as PacketVerdict))];
  if (words.includes("MATCHES_CLOSE")) words.push("UNDERPOWERED");
  return (
    <section className="pa-block" aria-labelledby="verdict-words-h">
      <h3 id="verdict-words-h">What the verdict words mean</h3>
      <ul>{words.map((word) => <li key={word}><strong>{plainVerdict(word).replace(/^./, (letter) => letter.toUpperCase())}</strong> (<VerdictLabel verdict={word} qualifier={false} /> in the files). {VERDICT_MEANING[word]}</li>)}</ul>
    </section>
  );
}

export function MarketComparisonGuide({ rows }: { rows: CanonicalFigure[] }) {
  const inplay = rows.filter((row) => row.n_unit === "games").length;
  const guide: Array<[string, string, string]> = [
    [`Verdict table, ${rows.length - inplay} rows`, "Yes", "One forecast per game against the closing price, with the bookmaker margin removed. The gap has a 95% interval."],
    ["In play, after the data repair", "Yes, without an interval", "The model against the Kalshi price at the same moments. The gap is printed, but no interval is published, so it is not a test."],
    [`Older in-play results, ${inplay} rows`, "Yes, on faulty recordings", "The same comparison with a 95% interval that resamples whole games, on recordings that later failed a data check."],
    ["Reliability, Brier parts, sharpness", "Side by side only", "Model and market are each set against what happened. No interval is published for the difference between them, so these are not a test."],
    ["Baseline column", "No", "A constant 50% forecast. Scoring better than it says nothing about the market."],
  ];
  return (
    <section className="pa-block" aria-labelledby="market-guide-h">
      <h3 id="market-guide-h">Which numbers compare with a market</h3>
      <table className="pa-table" role="table">
        <thead><tr><th scope="col">Part of the page</th><th scope="col">Market comparison?</th><th scope="col">What it sets against what</th></tr></thead>
        <tbody role="rowgroup">
          {guide.map(([part, market, what]) => <tr key={part} role="row"><th scope="row" role="rowheader">{part}</th><td role="cell" data-label="Market comparison?">{market}</td><td role="cell" data-label="What">{what}</td></tr>)}
          <tr role="row"><th scope="row" role="rowheader"><Link href="/analytics/forecaster/">Forecaster page</Link></th><td role="cell" data-label="Market comparison?">No</td><td role="cell" data-label="What">Our in-game forecast against our own pregame forecast.</td></tr>
        </tbody>
      </table>
    </section>
  );
}

export function SampleSizeTable({ rows }: { rows: CanonicalFigure[] }) {
  const sized = rows.filter((row) => row.mde != null && row.gap != null && row.ci95);
  if (!sized.length) return null;
  return (
    <section className="pa-block" aria-labelledby="sample-size-h">
      <h3 id="sample-size-h">Was the sample large enough to tell?</h3>
      <p>The 95% interval decides the reading: if it includes zero, the sample cannot tell. The last figure describes the sample, not the result: it is the gap a sample of that size would detect 80% of the time (the minimum detectable effect).</p>
      <table className="pa-table" role="table">
        <thead><tr><th scope="col">Row</th><th scope="col">Games</th><th scope="col">Measured gap</th><th scope="col">95% interval</th><th scope="col">Gap detectable with 80% power</th><th scope="col">Reading</th></tr></thead>
        <tbody role="rowgroup">
          {sized.map((row) => <tr key={row.key} role="row" data-power-key={row.key}>
            <th scope="row" role="rowheader">{SPORT[row.sport] ?? row.sport} {row.market}{row.devig ? `, ${row.devig} margin removal` : ""}</th>
            <td role="cell" data-label="Games">{count(row.n)}</td>
            <td role="cell" data-label="Measured gap">{signed(row.gap!)}</td>
            <td role="cell" data-label="95% interval">[{signed(row.ci95![0])}, {signed(row.ci95![1])}]</td>
            <td role="cell" data-label="Gap detectable with 80% power">{row.mde!.toFixed(4)}</td>
            <td role="cell" data-label="Reading">{row.ci95![0] > 0 || row.ci95![1] < 0 ? "Zero is outside the interval: the gap is resolved." : "Zero is inside the interval: cannot tell."}</td>
          </tr>)}
        </tbody>
      </table>
      {sized.length < rows.length ? <p>No such figure is published for the in-play results.</p> : null}
    </section>
  );
}
