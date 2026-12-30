// GapOverGame -- how far apart the model and the market are as the game goes on, and how unsure each one
// is. Source: public/data/showcase/market_convergence.json; the number of games comes from
// state_conditioned_calibration.json, which is built from the same recordings.
import { LinePair, type LinePanel } from "@/components/charts/LinePair";
import { Depth, Fold, PlainTable } from "@/components/charts/PageDepth";
import { count, sportInText, sportName } from "@/components/charts/answerMath";
import { snapshot } from "@/lib/analytics/labHelpers";

type Checkpoint = { n: number; mean_gap: number; mean_entropy_model_bits: number; mean_entropy_market_bits: number };
type Convergence = { checkpoints: Record<string, Record<string, Checkpoint>> };
type Games = { sports: Record<string, { n_files: number }> };

/** Extra innings are left out: only a few games reach them. */
const LAST_INNING = 9;
const UNIT: Record<string, { name: string; axis: string; ticks: number[] }> = {
  mlb: { name: "Inning", axis: "Inning", ticks: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
  soccer_intl: { name: "Minute", axis: "Minute (start of a five-minute range)", ticks: [0, 15, 30, 45, 60, 75, 90] },
};

/** The source groups soccer minutes in fives, named by their start; the last group holds minute 90 and all later
 *  ones (info_arrival_curve.py, checkpoint). */
const LAST_MINUTE = 90;
const pointName = (sport: string, x: number) =>
  sport === "mlb" ? `Inning ${x}` : x >= LAST_MINUTE ? `Minute ${x} and later` : `Minutes ${x} to ${x + 4}`;

export function gapPanels(): LinePanel[] {
  const games = snapshot<Games>("state_conditioned_calibration").sports;
  return Object.entries(snapshot<Convergence>("market_convergence").checkpoints).flatMap(([sport, points]) => {
    const unit = UNIT[sport];
    if (!unit) return [];
    const rows = Object.entries(points).map(([x, row]) => ({ x: Number(x), label: pointName(sport, Number(x)), n: row.n, values: { gap: row.mean_gap * 100, model: row.mean_entropy_model_bits, market: row.mean_entropy_market_bits } }))
      .filter((row) => sport !== "mlb" || row.x <= LAST_INNING).sort((a, b) => a.x - b.x);
    const fewest = rows.reduce((low, row) => (row.n < low.n ? row : low));
    return [{ key: sport, name: sportName(sport), xLabel: unit.axis, ticks: unit.ticks, rows,
      sample: `${count(rows.reduce((sum, row) => sum + row.n, 0))} forecasts from ${count(games[sport]?.n_files)} games. Fewest at one point: ${count(fewest.n)}, ${fewest.label.toLowerCase()}.` }];
  });
}

export function GapOverGame() {
  const panels = gapPanels();
  if (!panels.length) return null;
  const at = (panel: LinePanel, x: number) => pointName(panel.key, x).toLowerCase();
  const extremes = panels.map((panel) => {
    const sorted = [...panel.rows].sort((a, b) => a.values.gap - b.values.gap);
    const low = sorted[0], high = sorted[sorted.length - 1];
    return `${panel.name} from ${low.values.gap.toFixed(1)} points (${at(panel, low.x)}) to ${high.values.gap.toFixed(1)} (${at(panel, high.x)})`;
  });
  const surer = panels.map((panel) => `${panel.rows.filter((row) => row.values.model < row.values.market).length} of ${panel.rows.length} points in ${sportInText(panel.key)}`);
  const extra = Object.entries(snapshot<Convergence>("market_convergence").checkpoints.mlb ?? {}).filter(([inning]) => Number(inning) > LAST_INNING);
  const certain = panels.flatMap((panel) => panel.rows.filter((row) => row.values.model === 0).map((row) => `${at(panel, row.x)} of ${sportInText(panel.key)} (${count(row.n)} forecasts)`));
  return (
    <Depth id="gap-over-game-h" title="How far apart are model and market during a game?">
      <p>Both give a probability at the same moment. The first chart shows the average distance between the two. The second shows how unsure each one is: 1 bit is a coin toss, 0 bits is certain.</p>
      <LinePair id="gap-over-game" panels={panels} series={[{ key: "gap", name: "Average distance", tone: "third" }]} format={(value) => `${value.toFixed(1)} points`}
        yLabel="Average distance, percentage points" title={`Average distance between the two: ${extremes.join("; ")}`}
        caption={<>Distance is not error: it does not say which side was right. Rows repeat within a game, and the file has no interval, so a small step from one point to the next means little. Each soccer point is a range of five minutes, placed at its start; the last one, {LAST_MINUTE}, holds minute {LAST_MINUTE} and everything later.{extra.length ? ` Extra innings are left out (inning ${extra.map(([inning, row]) => `${inning}, ${count(row.n)} forecasts`).join("; ")}).` : null}</>} />
      <LinePair id="unsure-over-game" panels={panels} series={[{ key: "model", name: "Model", tone: "model" }, { key: "market", name: "Market", tone: "market" }]} format={(value) => `${value.toFixed(3)} bits`}
        yLabel="Average uncertainty, bits" title={`The model was surer than the market at ${surer.join(" and ")}`}
        caption={<>Being surer is not being right. The lines mostly fall because a result gets easier to see as the game goes on; that is expected.{certain.length ? ` The model's average is 0 bits in ${certain.join("; ")}: it called those results certain.` : null} The score by phase above shows which side was closer to the results. The same forecasts as in the first chart, with no interval.</>} />
      <Fold summary="The values behind both charts, as tables">
        {panels.map((panel) => <PlainTable key={panel.key} title={`${panel.name}, by ${UNIT[panel.key].name.toLowerCase()}`} head={[UNIT[panel.key].name, "Forecasts", "Average distance, points", "Model, bits", "Market, bits"]}
          rows={panel.rows.map((row) => [pointName(panel.key, row.x), count(row.n), row.values.gap.toFixed(1), row.values.model.toFixed(3), row.values.market.toFixed(3)])} />)}
      </Fold>
    </Depth>
  );
}
