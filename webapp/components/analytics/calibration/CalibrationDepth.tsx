// CalibrationDepth -- three sections of the calibration page that read more published files: every
// gap to a market price on one axis, the sample behind each sport, and the in-play score by month.
import { Depth, Fold, PlainTable } from "@/components/charts/PageDepth";
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { count, sportName } from "@/components/charts/answerMath";
import { crpsTally, gapRow, gapTally, marketGaps, PREGAME, sampleTables } from "@/components/charts/marketGaps.server";
import { snapshot } from "@/lib/analytics/labHelpers";

const ENDS: [string, string] = ["model better", "model worse"];
const GAP_AXIS = "Brier score, model minus market";

/** The first picture of the page: the pregame rows alone, on a scale that shows their intervals. */
export function PregameGaps() {
  const rows = marketGaps().filter((row) => row.group === PREGAME);
  if (!rows.length) return null;
  const tally = gapTally(rows);
  return (
    <RowChart id="pregame-gaps" rows={rows.map((row) => ({ ...gapRow(row), group: undefined }))} axisLabel={GAP_AXIS} ends={ENDS} signed
      title={`Before the game: ${tally.worse} of ${rows.length} intervals lie wholly on the worse side, ${tally.unclear} cross zero, ${tally.better === 0 ? "none lies" : `${tally.better} lie`} on the better side`}
      caption="One forecast per game against the closing price. The two NBA rows are the same games, against a price whose capture time is unverified. The soccer row is provisional (note 1 under the verdict table). More games make a narrower interval: compare the MLB row with the NBA rows." />
  );
}

export function MarketGapSection() {
  const gaps = marketGaps();
  const tally = gapTally(gaps);
  const crps = crpsTally();
  return (
    <Depth id="gaps-h" title="The gaps to the market, on one scale">
      <p>Each row is one published comparison of a win or total probability with a market price. A dot to the right of the zero line means the model scored worse. When the line through the dot crosses zero, the sample cannot tell. The chart at the top of the page shows the pregame rows alone, on a scale that fits them.</p>
      <RowChart id="market-gaps" rows={gaps.map(gapRow)} axisLabel={GAP_AXIS} ends={ENDS} signed
        title={`${tally.worse} of ${gaps.length} intervals lie wholly on the worse side, ${tally.unclear} cross zero, and ${tally.better === 0 ? "none lies" : `${tally.better} lie`} wholly on the better side`}
        caption={<>The {gaps.length} Brier comparisons with a 95% interval in the two result files this chart reads. Later clean-ups of the MLB recordings are not drawn; the note under the older in-play results gives them. The two NBA pregame rows are the same games, against a price whose capture time is unverified. The soccer O/U 2.5 row is provisional (note 1 under the verdict table). The two rows for every recorded moment, and the two soccer rows at a fixed minute, come from recordings that later failed a data check, so read their size with care. The checkpoint rows are a single recording period. The {crps.rows} MLB run-total and run-margin rows use a different score (CRPS) and cannot share this axis. In {crps.better} of them the interval lies wholly on the model's better side. Those {crps.better} are small samples ({crps.minN} to {crps.maxN} games) from recordings that later failed the same data check, and they have not been run again on the repaired ones. Every row is in <a href="https://github.com/neeljshah/court-vision/blob/master/webapp/public/data/showcase/cross_sport_scoreboard.json">the result file</a>.</>} />
    </Depth>
  );
}

export function CalibrationSamples() {
  return (
    <Depth id="samples-h" title="The sample behind each sport">
      <p>Count games, not forecasts. Forecasts recorded minutes apart in one game share one result, so thousands of them can carry little more evidence than the games they came from.</p>
      <Fold summary="Games and forecasts behind each comparison, by sport">
        {sampleTables().map(({ sport, rows }) => (
          <PlainTable key={sport} title={sportName(sport)} head={["Comparison", "Games", "Forecasts scored", "Date of the figure"]} rows={rows} />
        ))}
      </Fold>
    </Depth>
  );
}

type Month = { n: number; model_brier: number; market_brier: number; model_ece: number; market_ece: number };

export function CalibrationMonths() {
  const file = snapshot<Record<string, unknown>>("calibration_over_time");
  const published = Object.entries(file).flatMap(([sport, months]) =>
    months && typeof months === "object" && !Array.isArray(months) ? Object.entries(months as Record<string, Month>).map(([month, row]) => ({
      ...row, key: `${sport}-${month}`,
      label: `${sportName(sport)}, ${new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}`,
    })) : []);
  const rows = published.map((row): ChartRow => ({
    key: row.key, label: row.label, sub: `${count(row.n)} forecasts`,
    points: [{ name: "Model", value: row.model_brier, tone: "model" }, { name: "Market", value: row.market_brier, tone: "market" }],
  }));
  const gap = (row: Month) => `${row.model_brier > row.market_brier ? "+" : ""}${(row.model_brier - row.market_brier).toFixed(4)}`;
  const worse = rows.filter((row) => row.points[0].value > row.points[1].value).length;
  return (
    <Depth id="months-h" title="Month by month">
      <RowChart id="brier-months" rows={rows} axisLabel="Brier score (lower is better)"
        title={`The model scored worse than the market in ${worse} of ${rows.length} sport-months`}
        caption="In-play win probability on the repaired recordings, split by calendar month. Forecasts are counted, not games, and no interval is published by month, so a change from one month to the next is not a trend. Do not compare the two sports: a drawn soccer match is graded 0.5, and MLB has no draws." />
      <Fold summary="The gap in each month, as a table">
        <PlainTable title="The gap in each month" head={["Month", "Forecasts", "Brier gap, model minus market", "Model ECE", "Market ECE"]}
          rows={published.map((row) => [row.label, count(row.n), gap(row), row.model_ece.toFixed(4), row.market_ece.toFixed(4)])} />
      </Fold>
      <p>A lower model score in a later month is not by itself progress: the market&apos;s score on the same games moves too, so read the gap. Two months per sport do not show a trend. ECE is the average distance between forecast and observed frequency.</p>
    </Depth>
  );
}
