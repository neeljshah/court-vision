// StatePictures.tsx -- the whole snapshot at once: every published state against its own forecast range,
// then every same-range comparison between neighbouring phases. The explorer below shows one pair at a time.
import { bandName, count, pct, phaseName, sportName } from "@/components/charts/answerMath";
import { sameBandContrasts, type StateContrastSport, type StatePopulation } from "@/lib/analytics/stateContrasts";
import { PlotSection, points, RowPlot, signedPoints, wholePct } from "../novel/RowPlot";

const SOURCE = "public/data/showcase/why_attribution.json";
const range = (band: string): [number, number] => { const [lo, hi] = band.split("-").map(Number); return [lo, hi]; };
export const inRange = (state: StatePopulation) => { const [lo, hi] = range(state.probabilityBand); return state.meanOutcomeFrequency >= lo && state.meanOutcomeFrequency <= hi; };

/** Each phase-and-range state once, although the file repeats it in several comparisons. */
export function uniqueStates(sport: StateContrastSport): StatePopulation[] {
  const seen = new Map<string, StatePopulation>();
  const phases = [...new Set(sport.adjacentTimePairs.flatMap((pair) => [pair.fromTime, pair.toTime]))];
  for (const row of sport.contrasts) for (const state of [row.from, row.to]) seen.set(`${state.time}|${state.probabilityBand}`, state);
  return [...seen.values()].sort((a, b) => range(a.probabilityBand)[0] - range(b.probabilityBand)[0] || phases.indexOf(a.time) - phases.indexOf(b.time));
}

const NOTE: Record<string, string> = { soccer_intl: " A win counts as one and a draw as half, so many draws pull the average towards 50% even when the forecast was low." };
/** What is forecast: the result of the team listed as the home team. Soccer draws are coded as half a win. */
export const outcomeName = (sport: string) => sport === "soccer_intl" ? "average home result" : "share of home wins";
export const outcomeText = (sport: string, value: number) => sport === "soccer_intl" ? `average home result ${pct(value)}` : `home team won ${pct(value)}`;

export function StatePictures({ sports, games }: { sports: StateContrastSport[]; games: Record<string, { n_games: number }> }) {
  return <>
    <PlotSection id="every-state" title="Did the result land inside the forecast range?" lead="Every forecast here is for the team listed as the home team. The shaded box is the range the forecasts fell in. In MLB the mark is how often the home team won. In soccer it is the average home result, where a win is one and a draw is half. A mark outside its box means the forecasts in that state were too high or too low.">
      {sports.map((sport) => {
        const states = uniqueStates(sport), inside = states.filter(inRange).length;
        return <RowPlot key={sport.sport} id={`sc-states-${sport.sport}`} title={`${sportName(sport.sport)}: the ${outcomeName(sport.sport)} landed inside the forecast range in ${inside} of ${states.length} states`}
          axis={sport.sport === "soccer_intl" ? "Average home result (win 100%, draw 50%, loss 0%)" : "Share of forecasts after which the home team won"} ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]} tickText={wholePct} source={SOURCE}
          legend={[{ mark: "band", text: "Forecast range" }, { mark: "fill", text: "Result, inside the range" }, { mark: "ring", text: "Result, outside the range" }]}
          rows={states.map((state) => ({ id: `${state.time}|${state.probabilityBand}`, label: `Forecast ${bandName(state.probabilityBand)}`, sub: `${phaseName(state.time)}, ${count(state.n)} forecasts`, band: range(state.probabilityBand),
            points: [{ value: state.meanOutcomeFrequency, mark: inRange(state) ? "fill" as const : "ring" as const }], text: <>{sport.sport === "soccer_intl" ? "average home result" : "home team won"} <strong>{pct(state.meanOutcomeFrequency)}</strong>{inRange(state) ? "" : ", outside"}</> }))}
          caption={`${count(games[sport.sport]?.n_games)} games. Only states with at least 30 forecasts that also have a neighbour in the file are shown.${NOTE[sport.sport] ?? ""} One game supplies many forecasts with one result, so a few games can move a mark a long way. No interval is published.`} />;
      })}
    </PlotSection>
    <PlotSection id="every-shift" title="Every change from one phase to the next" lead="Each row keeps the forecast range fixed and compares two neighbouring phases. Zero would mean that the home team did equally well after the same forecast in both.">
      {sports.map((sport) => {
        const rows = sameBandContrasts(sport.contrasts).sort((a, b) => Math.abs(b.winprobDelta) - Math.abs(a.winprobDelta));
        if (!rows.length) return null;
        const limit = Math.ceil(Math.abs(rows[0].winprobDelta) * 10) / 10;
        return <RowPlot key={sport.sport} id={`sc-shifts-${sport.sport}`} title={`${sportName(sport.sport)}: the ${outcomeName(sport.sport)} differed by 5 points or more in ${rows.filter((row) => Math.abs(row.winprobDelta) >= 0.05).length} of ${rows.length} comparisons`}
          axis={`${outcomeName(sport.sport).replace(/^./, (c) => c.toUpperCase())}, later phase minus earlier phase, percentage points`} ticks={[-limit, -limit / 2, 0, limit / 2, limit]} tickText={signedPoints} zero={0} bars open={8} source={SOURCE}
          rows={rows.map((row) => ({ id: `${row.from.time}|${row.to.time}|${row.from.probabilityBand}`, label: `Forecast ${bandName(row.from.probabilityBand)}`, sub: `${phaseName(row.from.time)}, then ${phaseName(row.to.time)}`, points: [{ value: row.winprobDelta }],
            text: <><strong>{points(row.winprobDelta)}</strong>, {count(row.from.n)} and {count(row.to.n)} forecasts</> }))}
          caption={`Largest difference first. The scale fits this sport, so bar lengths cannot be compared between the two charts. The two phases can hold different games.${NOTE[sport.sport] ?? ""} No interval is published.`} />;
      })}
    </PlotSection>
  </>;
}
