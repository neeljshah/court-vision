// BlowoutDepth.tsx -- two views of blowout_dynamics.json that the threshold panels do not give:
// how games split by their last recorded margin, and the timing as a share of the recorded clock.
import { count, pct, sportName, wilson95 } from "@/components/charts/answerMath";
import type { BlowoutTimingSport } from "@/lib/analytics/blowoutTiming";
import { PlotSection, RowPlot, wholePct } from "../novel/RowPlot";

const SOURCE = "public/data/showcase/blowout_dynamics.json";

export interface MarginGroup { id: string; label: string; games: number }
export interface TimingRow { threshold: number; n_games_decided: number; masked_below_floor: boolean; decided_clock_mean?: number; decided_clockfrac_p25?: number; decided_clockfrac_median?: number; decided_clockfrac_p75?: number }
export interface BlowoutSource { sports: Record<string, { thresholds: TimingRow[] }> }

const unitOf = (n: number, unit: string) => n === 1 ? unit.replace(/s$/, "") : unit;

/** Splits games into groups that do not overlap, from the nested counts "margin of at least k". */
export function marginGroups(sport: BlowoutTimingSport): MarginGroup[] {
  const rows = sport.thresholds.filter((row) => !row.masked);
  if (!rows.length) return [];
  const last = rows[rows.length - 1];
  return [
    { id: "under", label: rows[0].threshold === 1 ? "Level" : `Under ${rows[0].threshold} ${sport.unit}`, games: rows[0].nGamesTotal - rows[0].nGamesDecided },
    ...rows.slice(0, -1).map((row, index) => {
      const next = rows[index + 1];
      const label = next.threshold - row.threshold === 1 ? `Exactly ${row.threshold} ${unitOf(row.threshold, sport.unit)}` : `${row.threshold} to ${next.threshold - 1} ${sport.unit}`;
      return { id: String(row.threshold), label, games: row.nGamesDecided - next.nGamesDecided };
    }),
    { id: "top", label: `${last.threshold} ${unitOf(last.threshold, sport.unit)} or more`, games: last.nGamesDecided },
  ];
}

export function BlowoutDepth({ sports, source }: { sports: BlowoutTimingSport[]; source: BlowoutSource }) {
  const timing = sports.flatMap((sport) => (source.sports[sport.sport]?.thresholds ?? []).flatMap((row) =>
    !row.masked_below_floor && row.decided_clockfrac_p25 !== undefined && row.decided_clockfrac_median !== undefined && row.decided_clockfrac_p75 !== undefined
      ? [{ sport, row, lo: row.decided_clockfrac_p25, mid: row.decided_clockfrac_median, hi: row.decided_clockfrac_p75 }] : []));
  const first = timing[0];
  return <>
    <PlotSection id="margins" title="How wide was the last margin?" lead="The panels further down count a game once for every margin it reached. Here each game appears once, in the group of its last recorded margin.">
      {sports.map((sport) => {
        const groups = marginGroups(sport);
        const total = groups.reduce((sum, group) => sum + group.games, 0);
        if (!total) return null;
        const top = groups.reduce((a, b) => b.games > a.games ? b : a);
        return <RowPlot key={sport.sport} id={`bt-margins-${sport.sport}`} title={`${sportName(sport.sport)}: the largest group is "${top.label.toLowerCase()}", with ${count(top.games)} of ${count(total)} games`}
          axis="Share of games" ticks={[0, 0.2, 0.4, 0.6, 0.8]} tickText={wholePct} zero={0} bars source={SOURCE}
          rows={groups.map((group) => {
            const ci = wilson95(group.games, total)!;
            return { id: group.id, label: group.label, sub: `${count(group.games)} games`, points: [{ value: group.games / total, lo: ci[0], hi: ci[1] }],
              text: <><strong>{pct(group.games / total)}</strong> ({pct(ci[0])} to {pct(ci[1])})</> };
          })}
          caption={`${count(total)} recorded games with enough score records. The lines are 95% intervals worked out on this page from the counts. The last group has no upper limit, so it is wider than the others. The last record may not be the final score.`} />;
      })}
    </PlotSection>
    {first ? <PlotSection id="clock-share" title="How much of the game had gone?">
      <RowPlot id="bt-clock-share" title={`${sportName(first.sport.sport)}: in half of the games with a last margin of ${first.row.threshold} ${unitOf(first.row.threshold, first.sport.unit)} or more, it was there for good by ${pct(first.mid, 0)} of the recorded clock`}
        axis="Share of the recorded game clock already gone" ticks={[0, 0.25, 0.5, 0.75, 1]} tickText={wholePct} source={SOURCE}
        legend={[{ mark: "fill", text: "Median" }, { mark: "range", text: "Middle half of the games" }]}
        rows={timing.map(({ sport, row, lo, mid, hi }) => ({ id: `${sport.sport}-${row.threshold}`, label: `${sportName(sport.sport)}, ${row.threshold} ${unitOf(row.threshold, sport.unit)} or more`, sub: `${count(row.n_games_decided)} games`,
          points: [{ value: mid, lo, hi }], text: <><strong>{pct(mid, 0)}</strong>, middle half {pct(lo, 0)} to {pct(hi, 0)}</> }))}
        caption="Only games that kept the margin to the last record are counted. Each time is divided by the clock at that game's own last record. Two runs and one goal are not equal leads, and innings are not minutes, so compare rows within a sport. The range is a spread between games, not an interval for the median." />
      <table className="pa-table"><caption className="sr-only">Average and median time a margin was reached for good</caption>
        <thead><tr><th scope="col">Margin</th><th scope="col">Games</th><th scope="col">Median time</th><th scope="col">Average time</th></tr></thead>
        <tbody>{timing.map(({ sport, row }) => <tr key={`${sport.sport}-${row.threshold}`}>
          <th scope="row">{sportName(sport.sport)}, {row.threshold} {unitOf(row.threshold, sport.unit)}</th>
          <td data-label="Games">{count(row.n_games_decided)}</td>
          <td data-label="Median time">{sport.clockField} {sport.thresholds.find((item) => item.threshold === row.threshold)?.median ?? "not published"}</td>
          <td data-label="Average time">{sport.clockField} {row.decided_clock_mean?.toFixed(1) ?? "not published"}</td>
        </tr>)}</tbody></table>
    </PlotSection> : null}
  </>;
}
