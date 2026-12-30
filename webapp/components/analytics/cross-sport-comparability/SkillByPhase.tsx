// SkillByPhase -- the Brier score of model and market against always giving the average result, by phase
// of the game. Source: public/data/showcase/brier_skill_scores.json (bss_model_vs_clim, bss_market_vs_clim).
import Link from "next/link";
import { Depth, Fold, PlainTable } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { count, phaseLabel, sportInText, sportName } from "@/components/charts/answerMath";
import { snapshot } from "@/lib/analytics/labHelpers";

type Grain = { n: number; below_floor: boolean; brier_clim: number; brier_model: number; brier_market: number; bss_model_vs_clim: number | null; bss_market_vs_clim: number | null };
type Skill = { sports: Record<string, { grains: Record<string, Grain> }> };
type Games = { sports: Record<string, { n_files: number }> };
export type SkillRow = { sport: string; phase: string; model: number; market: number; grain: Grain };

export function skillRows(): SkillRow[] {
  return Object.entries(snapshot<Skill>("brier_skill_scores").sports).flatMap(([sport, { grains }]) => Object.entries(grains).flatMap(([phase, grain]) =>
    grain.below_floor || grain.bss_model_vs_clim === null || grain.bss_market_vs_clim === null ? [] : [{ sport, phase, model: grain.bss_model_vs_clim, market: grain.bss_market_vs_clim, grain }]));
}

const label = (phase: string) => (phase === "all" ? "All forecasts" : phaseLabel(phase));

export function SkillByPhase() {
  const rows = skillRows();
  if (!rows.length) return null;
  const games = snapshot<Games>("state_conditioned_calibration").sports;
  const sports = [...new Set(rows.map((row) => row.sport))];
  const phases = rows.filter((row) => row.phase !== "all");
  const title = sports.map((sport) => {
    const own = phases.filter((row) => row.sport === sport);
    return `${sportName(sport)}: the model scored better than a constant forecast in ${own.filter((row) => row.model > 0).length} of ${own.length} phases, the market in ${own.filter((row) => row.market > 0).length}`;
  }).join(". ");
  const chart = rows.map(({ sport, phase, model, market, grain }): ChartRow => ({
    key: `${sport}-${phase}`, group: `${sportName(sport)}, ${count(games[sport]?.n_files)} games`, label: label(phase), sub: `${count(grain.n)} forecasts`,
    points: [{ name: "Model", value: model, tone: "model" }, { name: "Market", value: market, tone: "market" }],
  }));
  const constant = rows.filter((row) => row.phase === "all").map((row) => `${row.grain.brier_clim.toFixed(4)} in ${sportInText(row.sport)}`).join(", ");
  return (
    <Depth id="skill-h" title="Model and market against a constant forecast">
      <p>This scale sets the Brier score beside the simplest forecast there is: always give the sport&apos;s average result. Zero means no better than that, 1 means every result was called correctly and with certainty, and below zero is worse than the constant forecast.</p>
      <RowChart id="skill-by-phase" rows={chart} signed format={(value) => value.toFixed(3)} title={title}
        axisLabel="Improvement on the constant forecast, as a share of its Brier score" ends={["worse than constant", "better"]}
        caption={<>Compare model with market inside a row, not one sport with another. The market is ahead of the model in {rows.filter((row) => row.market > row.model).length} of {rows.length} rows. The average result is taken from the same games, and soccer draws count as half a win, which makes the constant forecast hard to improve on there (its Brier score is {constant}). Forecasts with no recorded inning or minute are in &quot;All forecasts&quot; only. Many forecasts come from one game, and no interval is published.</>} />
      <p>The <Link href="/analytics/novel/#market">chart on the page of new measures</Link> uses a different reference, a forecast that knows only the scoreboard. Its figures are not the same quantity as these.</p>
      <Fold summary="The Brier scores behind this chart, as a table">
        <PlainTable title="Brier scores behind the constant-forecast comparison" head={["Sport and phase", "Forecasts", "Constant forecast", "Model", "Market"]}
          rows={rows.map(({ sport, phase, grain }) => [`${sportName(sport)}, ${label(phase).toLowerCase()}`, count(grain.n), grain.brier_clim.toFixed(4), grain.brier_model.toFixed(4), grain.brier_market.toFixed(4)])} />
      </Fold>
    </Depth>
  );
}
