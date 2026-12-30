// BinIntervals -- every probability bin of the reliability diagrams as one row: what happened minus the
// forecast, with its 95% interval. Source: public/data/showcase/calibration_stability.json.
import { Depth, Fold } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { count, sportInText, sportName } from "@/components/charts/answerMath";
import { snapshot } from "@/lib/analytics/labHelpers";

type Bin = { bin_lo: number; bin_hi: number; n: number; n_games: number; gap: number; gap_ci: [number, number]; mean_y_ci: [number, number]; low_n: boolean };
type Side = { bins: Bin[] };
type Sport = { n_games: number; n_rows: number; sides: { model_prob: Side; market_prob: Side } };
type Stability = { min_games_per_bin_floor: number; sports: Record<string, Sport> };

const SIDES = [["model_prob", "Model", "model"], ["market_prob", "Market", "market"]] as const;
const range = (bin: Bin) => `${Math.round(bin.bin_lo * 100)}% to ${Math.round(bin.bin_hi * 100)}%`;

/** The bins with enough games whose interval leaves out zero, and how many had enough games. */
export function clearBins(side: Side): { clear: Bin[]; read: number } {
  const read = side.bins.filter((bin) => !bin.low_n);
  return { clear: read.filter((bin) => bin.gap_ci[0] > 0 || bin.gap_ci[1] < 0), read: read.length };
}

export function binRows(sport: string, data: Sport, floor: number): ChartRow[] {
  return SIDES.flatMap(([key, name, tone]) => data.sides[key].bins.map((bin): ChartRow => ({
    key: `${sport}-${tone}-${bin.bin_lo}`, group: `${name}, ${count(data.n_games)} games`,
    label: `Forecast ${range(bin)}`, sub: `${count(bin.n_games)} games, ${count(bin.n)} forecasts`,
    points: [bin.low_n ? { name: `Under ${floor} games`, value: bin.gap * 100, tone: "third" } : { name, value: bin.gap * 100, tone }],
    ci: [bin.gap_ci[0] * 100, bin.gap_ci[1] * 100],
  })));
}

function BinChart({ sport, data, floor }: { sport: string; data: Sport; floor: number }) {
  const model = clearBins(data.sides.model_prob);
  const market = clearBins(data.sides.market_prob);
  const bins = [...data.sides.model_prob.bins, ...data.sides.market_prob.bins];
  const thin = bins.filter((bin) => bin.low_n).length;
  const same = bins.filter((bin) => bin.mean_y_ci[0] === bin.mean_y_ci[1]).length;
  return (
    <RowChart id={`bin-intervals-${sport}`} rows={binRows(sport, data, floor)} signed format={(value) => value.toFixed(1)}
      axisLabel="What happened minus the forecast, in percentage points" ends={["happened less often than forecast", "happened more often"]}
      title={`${sportName(sport)}: ${model.clear.length} of ${model.read} model intervals and ${market.clear.length} of ${market.read} market intervals leave out zero`}
      caption={<>{count(data.n_rows)} forecasts from {count(data.n_games)} {sportInText(sport)} games, each side grouped by its own forecast, so a model row and a market row hold different moments. The intervals resample whole games.{thin ? ` ${thin} rows with a hollow mark rest on fewer than ${floor} games: they are drawn but not counted in the title.` : null}{same ? ` In ${same} rows every resample gave the same result rate, so the interval does not show how results could vary and is too narrow.` : null}{sport === "soccer_intl" ? " A drawn match counts as half." : null}</>} />
  );
}

export function BinIntervals() {
  const { sports, min_games_per_bin_floor: floor } = snapshot<Stability>("calibration_stability");
  const [first, ...others] = Object.entries(sports);
  if (!first) return null;
  const { clear } = clearBins(first[1].sides.model_prob);
  const list = (bins: Bin[]) => bins.map(range).join(", ");
  const under = list(clear.filter((bin) => bin.gap < 0));
  const over = list(clear.filter((bin) => bin.gap > 0));
  const found = [under ? `less often than forecast at ${under}` : "", over ? `more often than forecast at ${over}` : ""].filter(Boolean).join(", and ");
  const total = Object.values(sports).reduce((sum, sport) => sum + sport.sides.model_prob.bins.length + sport.sides.market_prob.bins.length, 0);
  return (
    <Depth id="bin-intervals-h" title="Which bins miss by more than chance?">
      <p>The same bins as in the diagrams, one row each. A line that crosses zero means this sample cannot tell the miss from chance.{found ? ` In the rows of the ${sportName(first[0])} model that do not cross it, the outcome happened ${found}.` : null}</p>
      <BinChart sport={first[0]} data={first[1]} floor={floor} />
      <p>{total} bins are read at once with no correction. With no true miss anywhere, about one 95% interval in twenty would still leave out zero.</p>
      {others.map(([sport, data]) => (
        <Fold key={sport} summary={`${sportName(sport)}: the same chart, on ${count(data.n_games)} games`}>
          <BinChart sport={sport} data={data} floor={floor} />
        </Fold>
      ))}
    </Depth>
  );
}
