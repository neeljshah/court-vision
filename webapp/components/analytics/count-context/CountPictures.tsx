// CountPictures.tsx -- all twelve counts side by side, the change that goes with one more ball or
// strike, and what happened to the pitch by count group. Reads the page's own parsed snapshot.
import { count, pct } from "@/components/charts/answerMath";
import { countClassLabel } from "@/components/analytics/pitchLabels";
import type { CountContextData } from "@/lib/analytics/countContext";
import type { ExactCountData } from "@/lib/analytics/exactCountContext";
import { PlotSection, points, RowPlot, signedPoints, wholePct } from "../novel/RowPlot";

const SOURCE = "public/data/showcase/mlb_count_leverage.json";

export interface CountStep { id: string; added: "strike" | "ball"; change: number }

/** Change in the strike-zone share between each count and the count one strike or one ball later. */
export function countSteps(data: ExactCountData): CountStep[] {
  const zone = new Map(data.rows.map((row) => [row.id, row.inZoneRate]));
  return (["strike", "ball"] as const).flatMap((added) => data.rows.flatMap((row) => {
    const next = added === "strike" ? `${row.balls}-${row.strikes + 1}` : `${row.balls + 1}-${row.strikes}`;
    const to = zone.get(next);
    return row.inZoneRate !== null && to != null ? [{ id: `${row.id} to ${next}`, added, change: to - row.inZoneRate }] : [];
  }));
}

export function CountPictures({ data, exact }: { data: CountContextData; exact: ExactCountData }) {
  const zones = exact.rows.filter((row) => row.inZoneRate !== null).sort((a, b) => b.inZoneRate! - a.inZoneRate!);
  const sized = exact.rows.filter((row) => row.n !== null).sort((a, b) => b.n! - a.n!);
  const steps = countSteps(exact);
  const total = sized.reduce((sum, row) => sum + row.n!, 0);
  const outcomes = data.classes.filter((item) => item.outcomes.strikeRate !== null && item.outcomes.ballRate !== null && item.outcomes.inplayRate !== null);
  if (!zones.length || !steps.length || !outcomes.length) return null;
  const down = steps.filter((step) => step.added === "strike"), up = steps.filter((step) => step.added === "ball");
  const ahead = outcomes.find((item) => item.id === "ahead"), behind = outcomes.find((item) => item.id === "behind");
  return <>
    <PlotSection id="all-counts" title="All twelve counts side by side" lead="A count is written balls first, then strikes: 3-1 means three balls and one strike before the pitch.">
      <RowPlot id="cc-zone" title={`Pitchers hit the strike zone most at ${zones[0].id} and least at ${zones[zones.length - 1].id}`}
        axis="Share of pitches" ticks={[0.3, 0.4, 0.5, 0.6, 0.7]} tickText={wholePct} source={SOURCE}
        legend={[{ mark: "fill", text: "In the strike zone" }, { mark: "ring", text: "Recorded as a strike (called, missed or foul)" }]}
        rows={zones.map((row) => ({ id: row.id, label: row.id, sub: `${count(row.n)} pitches`, points: [...(row.strikeRate === null ? [] : [{ value: row.strikeRate, mark: "ring" as const }]), { value: row.inZoneRate! }],
          text: <><strong>{pct(row.inZoneRate!)}</strong> in the zone{row.strikeRate === null ? null : <>, {pct(row.strikeRate)} strikes</>}</> }))}
        caption={`${count(total)} pitches, 2025 MLB season, in order of the strike-zone share. The axis starts at 30%. A ball put in play is not recorded as a strike, so the two shares measure different things.`} />
      <RowPlot id="cc-size" title={`${sized[0].id} is the most common count: ${pct(sized[0].n! / total)} of all pitches`} axis="Share of all pitches" ticks={[0, 0.1, 0.2, 0.3]} tickText={wholePct} zero={0} bars source={SOURCE}
        rows={sized.map((row) => ({ id: row.id, label: row.id, points: [{ value: row.n! / total }], text: <><strong>{pct(row.n! / total)}</strong>, {count(row.n)} pitches</> }))}
        caption={`The same ${count(total)} pitches. Every plate appearance starts at 0-0, so that count leads. The rare counts at the bottom carry the least evidence.`} />
    </PlotSection>
    <PlotSection id="one-more" title="One more strike, one more ball" lead="Each row compares two neighbouring counts. It shows how the strike-zone share differs between them.">
      <RowPlot id="cc-steps" title={`The strike-zone share was lower after ${down.filter((s) => s.change < 0).length} of ${down.length} added strikes and higher after ${up.filter((s) => s.change > 0).length} of ${up.length} added balls`}
        axis="Difference in the strike-zone share, percentage points" ticks={[-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15]} tickText={signedPoints} zero={0} bars source={SOURCE}
        rows={steps.map((step) => ({ id: step.id, label: step.id, sub: `one more ${step.added}`, points: [{ value: step.change }], text: <strong>{points(step.change)}</strong> }))}
        caption="Differences between the shares in the first chart, worked out on this page. The two counts hold different pitchers and batters, so a row is not the effect of one ball or one strike. No interval is published." />
    </PlotSection>
    <PlotSection id="results" title="What happened to the pitch?">
      <RowPlot id="cc-results" title={ahead && behind ? `A pitch was a ball ${pct(ahead.outcomes.ballRate!)} of the time with the pitcher ahead, and ${pct(behind.outcomes.ballRate!)} with him behind` : "Recorded result by count group"}
        axis="Share of pitches with a recorded result" ticks={[0, 0.2, 0.4, 0.6]} tickText={wholePct} source={SOURCE}
        legend={[{ mark: "ring", text: "Strike" }, { mark: "square", text: "Ball" }, { mark: "fill", text: "Put in play" }]}
        rows={outcomes.map((item) => ({ id: item.id, label: countClassLabel(item.id), sub: `${count(item.outcomes.nType)} pitches`,
          points: [{ value: item.outcomes.strikeRate!, mark: "ring" as const }, { value: item.outcomes.ballRate!, mark: "square" as const }, { value: item.outcomes.inplayRate! }],
          text: <>strike {pct(item.outcomes.strikeRate!)}, ball {pct(item.outcomes.ballRate!)}, in play {pct(item.outcomes.inplayRate!)}</> }))}
        caption="The first three groups cover every pitch once. Two strikes and three balls overlap them. The file does not separate a missed swing from a called strike or a foul." />
    </PlotSection>
  </>;
}
