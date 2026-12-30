// BrierByPhase -- the in-play Brier score of model and market in each phase of the game, from
// public/data/showcase/brier_skill_scores.json (grains other than "all"). The caption's late soccer
// figures come from state_conditioned_calibration.json.
import { Depth } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { count, phaseName, sportName } from "@/components/charts/answerMath";
import { snapshot } from "@/lib/analytics/labHelpers";

type Grain = { n: number; brier_model: number | null; brier_market: number | null; below_floor: boolean };
type Bucket = { time_bucket: string; prob_bucket: string; source: string; n: number; mean_p: number; mean_y: number };
type Skill = { sports: Record<string, { grains: Record<string, Grain> }> };

export function BrierByPhase() {
  const rows = Object.entries(snapshot<Skill>("brier_skill_scores").sports).flatMap(([sport, { grains }]) =>
    Object.entries(grains).flatMap(([phase, row]): ChartRow[] => phase === "all" || row.below_floor || row.brier_model === null || row.brier_market === null ? [] : [{
      key: `${sport}-${phase}`, group: sportName(sport), label: phaseName(phase).replace(/^./, (letter) => letter.toUpperCase()), sub: `${count(row.n)} forecasts`,
      points: [{ name: "Model", value: row.brier_model, tone: "model" }, { name: "Market", value: row.brier_market, tone: "market" }],
    }]));
  const worse = rows.filter((row) => row.points[0].value > row.points[1].value).length;
  const late = snapshot<{ sports: Record<string, { buckets: Bucket[] }> }>("state_conditioned_calibration").sports.soccer_intl.buckets
    .filter((row) => row.source === "model" && row.time_bucket === "75-90+");
  const low = late.find((row) => row.prob_bucket === "0-.2");
  const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
  return (
    <Depth id="phase-brier-h" title="Score by phase, model and market">
      <p>The Brier score is the average squared error of a probability; lower is better. Here model and market are scored on the same moments, so this chart does compare them. The cells further down do not.</p>
      <RowChart id="phase-brier" rows={rows} axisLabel="Brier score (lower is better)"
        title={`The model scored worse than the market in ${worse} of ${rows.length} phases`}
        caption={<>In-play win probability on the repaired recordings. No interval is published by phase. MLB scores fall late in the game because the result is nearly decided. Soccer scores are higher late in the match than at the start.{low ? <> In minutes 75-90+, {count(low.n)} of the model's {count(late.reduce((sum, row) => sum + row.n, 0))} forecasts were below 20% (average {pct(low.mean_p)}). The average result of those {count(low.n)} was {pct(low.mean_y)}, with a draw graded 0.5.</> : null} The soccer sample is small.</>} />
    </Depth>
  );
}
