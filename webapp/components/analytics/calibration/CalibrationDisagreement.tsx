// CalibrationDisagreement -- the in-play score of model and market, grouped by how far apart their two
// probabilities were at that moment. Source: public/data/showcase/market_disagreement_profile.json.
import Link from "next/link";
import { Depth } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { count, pct, sportInText, sportName } from "@/components/charts/answerMath";
import { snapshot } from "@/lib/analytics/labHelpers";

type Bucket = { bucket: string; n: number; model_brier: number; market_brier: number };
type Profile = { sports: Record<string, Bucket[]> };

/** "<.02" -> "Under 2 points apart"; ".02-.05" -> "2 to 5 points apart"; ">=.10" -> "10 points or more apart". */
export function apart(code: string): string {
  const [low, high] = [...code.matchAll(/\.\d+/g)].map((match) => Math.round(Number(match[0]) * 100));
  return `${code.startsWith("<") ? `Under ${low} points` : code.startsWith(">=") ? `${low} points or more` : `${low} to ${high} points`} apart`;
}

/** Part of a sport's whole Brier gap that comes from its last bucket, the widest disagreement. */
export function widestShare(buckets: Bucket[]): number {
  const gap = (row: Bucket) => row.n * (row.model_brier - row.market_brier);
  return gap(buckets[buckets.length - 1]) / buckets.reduce((sum, row) => sum + gap(row), 0);
}

export function CalibrationDisagreement() {
  const sports = Object.entries(snapshot<Profile>("market_disagreement_profile").sports);
  const rows = sports.flatMap(([sport, buckets]) => {
    const total = buckets.reduce((sum, row) => sum + row.n, 0);
    return buckets.map((row): ChartRow => ({
      key: `${sport}-${row.bucket}`, group: sportName(sport), label: apart(row.bucket), sub: `${count(row.n)} forecasts, ${pct(row.n / total, 0)}`,
      points: [{ name: "Model", value: row.model_brier, tone: "model" }, { name: "Market", value: row.market_brier, tone: "market" }],
    }));
  });
  if (!rows.length) return null;
  const worse = rows.filter((row) => row.points[0].value > row.points[1].value).length;
  return (
    <Depth id="disagree-h" title="When the model and the market disagree">
      <p>Each forecast is grouped by the distance between the model&apos;s probability and the market&apos;s at the same moment. If the model knew something the price did not, it should score better where the two are far apart.{worse === rows.length ? " In these recordings it does not." : ""}</p>
      <RowChart id="disagreement" rows={rows} axisLabel="Brier score (lower is better)"
        title={`Moments 10 points or more apart make up ${sports.map(([sport, buckets]) => `${pct(widestShare(buckets), 0)} of the gap in ${sportInText(sport)}`).join(" and ")}`}
        caption={`In-play win probability on the repaired recordings. The model scores worse than the market in ${worse} of ${rows.length} groups. Each part of the gap is computed here as forecasts times the score difference. Forecasts from one game share one result, and no interval is published for a group, so small differences in the closer groups mean little.`} />
      <p>The <Link href="/analytics/research/market-disagreement-brier-by-bucket/">research note on disagreement</Link> also shows how often each side was closer to the result.</p>
    </Depth>
  );
}
