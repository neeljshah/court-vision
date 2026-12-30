// CheckpointGaps -- the Brier gaps to a market price that are taken once per game at a fixed moment,
// for the sports that publish them, and one table of how the samples differ.
import { Depth, PlainTable } from "@/components/charts/PageDepth";
import { RowChart } from "@/components/charts/RowChart";
import { count, sportName } from "@/components/charts/answerMath";
import { CHECKPOINT, gapRow, gapTally, marketGaps } from "@/components/charts/marketGaps.server";
import { snapshot } from "@/lib/analytics/labHelpers";

type Stability = { min_games_per_bin_floor: number; sports: Record<string, { n_rows: number; n_games: number; sides: Record<string, { bins: Array<{ low_n: boolean }> }> }> };

export function CheckpointGaps() {
  const gaps = marketGaps().filter((row) => row.group === CHECKPOINT);
  const tally = gapTally(gaps);
  const stability = snapshot<Stability>("calibration_stability");
  return <>
    <Depth id="checkpoint-gaps-h" title="Gaps at fixed moments of a game">
      <p>A Brier gap taken once per game is a second measure that two sports share. It asks a different question from the reliability score above: how much worse the whole forecast scored, not only its calibration.</p>
      <RowChart id="checkpoint-gaps" rows={gaps.map((row) => ({ ...gapRow(row), group: sportName(row.sport), label: row.label.replace(`${sportName(row.sport)} `, "").replace(/^w/, "W") }))} signed axisLabel="Brier score, model minus market" ends={["model better", "model worse"]}
        title={`${tally.worse} of ${gaps.length} intervals lie wholly on the worse side and ${tally.unclear} cross zero`}
        caption="One forecast per game at each moment, with its 95% interval. The rows of one sport reuse the same games. The soccer rows are very small samples from recordings that later failed a data check and were not run again. The difference between the sports is partly a difference in sample and in market, so it is not a ranking." />
    </Depth>
    <Depth id="cross-samples-h" title="How the samples differ">
      <PlainTable title="In-play recordings behind the reliability scores" head={["Sport", "Games", "Forecasts", "Forecasts per game", "Model bins below the game floor"]}
        rows={Object.entries(stability.sports).map(([sport, row]) => {
          const bins = row.sides.model_prob?.bins ?? [];
          return [sportName(sport), count(row.n_games), count(row.n_rows), (row.n_rows / row.n_games).toFixed(0), `${bins.filter((bin) => bin.low_n).length} of ${bins.length}`];
        })} />
      <p className="pa-reading">A bin below the floor holds fewer than {stability.min_games_per_bin_floor} games.</p>
    </Depth>
  </>;
}
