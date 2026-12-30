// CalibrationDepth -- three sections of the calibration page that read more published files: every
// gap to a market price on one axis, the sample behind each sport, and the in-play score by month.
import { Depth, PlainTable } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { count, sportName } from "@/components/charts/answerMath";
import { crpsTally, gapRow, gapTally, marketGaps, PREGAME, sampleTables } from "@/components/charts/marketGaps.server";
import { snapshot } from "@/lib/analytics/labHelpers";

const ENDS: [string, string] = ["model better", "model worse"];
const GAP_AXIS = "Brier score, model minus market";

export function MarketGapSection() {
  const gaps = marketGaps();
  const tally = gapTally(gaps);
  const crps = crpsTally();
  const pregame = gaps.filter((row) => row.group === PREGAME);
  return (
    <Depth id="gaps-h" title="The gaps to the market, on one scale">
      <p>Each row is one published comparison of a win or total probability with a market price. A dot to the right of the zero line means the model scored worse. When the line through the dot crosses zero, the sample cannot tell.</p>
      <RowChart id="market-gaps" rows={gaps.map(gapRow)} axisLabel={GAP_AXIS} ends={ENDS} signed
        title={`${tally.worse} of ${gaps.length} intervals lie wholly on the worse side, ${tally.unclear} cross zero, and ${tally.better === 0 ? "none lies" : `${tally.better} lie`} wholly on the better side`}
        caption={<>The {gaps.length} Brier comparisons with a 95% interval in the two result files this chart reads. Later clean-ups of the MLB recordings are not drawn; the first note under the verdict table gives them. The two NBA pregame rows are the same games, against a price whose capture time is unverified. The soccer O/U 2.5 row is provisional (note 1 under the verdict table). The two rows for every recorded moment, and the two soccer rows at a fixed minute, come from recordings that later failed a data check, so read their size with care. The checkpoint rows are a single recording period. The {crps.rows} MLB run-total and run-margin rows use a different score (CRPS) and cannot share this axis. In {crps.better} of them the interval lies wholly on the model's better side. Those {crps.better} are small samples ({crps.minN} to {crps.maxN} games) from recordings that later failed the same data check, and they have not been run again on the repaired ones. Every row is in <a href="https://github.com/neeljshah/court-vision/blob/master/webapp/public/data/showcase/cross_sport_scoreboard.json">the result file</a>.</>} />
      <RowChart id="pregame-gaps" rows={pregame.map((row) => ({ ...gapRow(row), group: undefined }))} axisLabel={GAP_AXIS} ends={ENDS} signed
        title="The pregame rows again, on a scale that fits them"
        caption="Same figures as the first group above. More games make a narrower interval: compare the MLB row with the NBA rows." />
    </Depth>
  );
}

export function CalibrationSamples() {
  return (
    <Depth id="samples-h" title="The sample behind each sport">
      <p>Count games, not forecasts. Forecasts recorded minutes apart in one game share one result, so thousands of them can carry little more evidence than the games they came from.</p>
      {sampleTables().map(({ sport, rows }) => (
        <PlainTable key={sport} title={sportName(sport)} head={["Comparison", "Games", "Forecasts scored", "Date of the figure"]} rows={rows} />
      ))}
    </Depth>
  );
}

type Month = { n: number; model_brier: number; market_brier: number };

export function CalibrationMonths() {
  const file = snapshot<Record<string, unknown>>("calibration_over_time");
  const rows = Object.entries(file).flatMap(([sport, months]): ChartRow[] =>
    months && typeof months === "object" && !Array.isArray(months) ? Object.entries(months as Record<string, Month>).map(([month, row]) => ({
      key: `${sport}-${month}`,
      label: `${sportName(sport)}, ${new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}`,
      sub: `${count(row.n)} forecasts`,
      points: [{ name: "Model", value: row.model_brier, tone: "model" }, { name: "Market", value: row.market_brier, tone: "market" }],
    })) : []);
  const worse = rows.filter((row) => row.points[0].value > row.points[1].value).length;
  return (
    <Depth id="months-h" title="Month by month">
      <RowChart id="brier-months" rows={rows} axisLabel="Brier score (lower is better)"
        title={`The model scored worse than the market in ${worse} of ${rows.length} sport-months`}
        caption="In-play win probability on the repaired recordings, split by calendar month. Forecasts are counted, not games, and no interval is published by month, so a change from one month to the next is not a trend. Do not compare the two sports: a drawn soccer match is graded 0.5, and MLB has no draws." />
    </Depth>
  );
}
