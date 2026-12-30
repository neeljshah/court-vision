// Which kinds of idea held up: one row per kind from mechanism_survival.json, with a 95% interval,
// and the one sentence that tells the site's four counts of ideas that held apart. Server component.
import { RowChart, type ChartRow } from "@/components/charts/RowChart";
import { Fold, PlainTable } from "@/components/charts/PageDepth";
import { count, wilson95 } from "@/components/charts/answerMath";
import { heldCountsSentence, type HeldCounts, type KindTally } from "@/lib/analytics/researchLoopCounts.server";

/** The keys of the file in plain words. "situational" is the file's catch-all: no key word matched. */
const KIND: Record<string, string> = {
  situational: "Everything else", rest_fatigue: "Rest and fatigue", matchup: "Matchup", streak_momentum: "Streaks and momentum",
  official_referee: "Officials and strike zone", travel: "Travel", weather_park: "Weather and park",
};
/** A kind with fewer tests than this is printed as text: its interval would cover most of the axis. */
export const MIN_TESTS = 10;
const kindName = (id: string) => KIND[id] ?? id.replace(/_/g, " ");
const whole = (value: number) => `${value.toFixed(0)}%`;
const interval = (tally: KindTally): [number, number] | null => {
  const ci = wilson95(tally.held, tally.tested);
  return ci && [ci[0] * 100, ci[1] * 100];
};

export function KindsOfIdea({ kinds, overall, held }: { kinds: KindTally[]; overall: KindTally | null; held: HeldCounts | null }) {
  const drawn = kinds.filter(kind => kind.tested >= MIN_TESTS).sort((a, b) => b.held / b.tested - a.held / a.tested);
  if (!overall?.tested || !drawn.length) return null;
  const thin = kinds.filter(kind => kind.tested < MIN_TESTS), lowest = drawn[drawn.length - 1];
  const share = overall.held / overall.tested * 100;
  const contain = drawn.filter(kind => { const ci = interval(kind); return ci && ci[0] <= share && share <= ci[1]; }).length;
  const row = (tally: KindTally, label: string, group: string): ChartRow => ({
    key: tally.id, group, label, sub: `${count(tally.held)} of ${count(tally.tested)} tests`,
    points: [{ name: "Share that held", value: tally.held / tally.tested * 100 }], ci: interval(tally),
  });
  const line = (tally: KindTally, label: string) => {
    const ci = interval(tally);
    return [label, count(tally.recorded), count(tally.tested), count(tally.held), tally.tested ? whole(tally.held / tally.tested * 100) : "none", ci ? `${whole(ci[0])} to ${whole(ci[1])}` : "none"];
  };
  return <section id="kinds" className="lc-kinds" aria-labelledby="kinds-title">
    <h2 id="kinds-title">Which kinds of idea held up?</h2>
    <RowChart id="kinds-of-idea"
      title={`${kindName(lowest.id)}: ${count(lowest.held)} of ${count(lowest.tested)} tests held, the lowest share of the ${count(drawn.length)} kinds drawn. All kinds together: ${count(overall.held)} of ${count(overall.tested)}`}
      axisLabel="Share of tests in which the idea held (%)" format={whole}
      rows={[...drawn.map(kind => row(kind, kindName(kind.id), "By kind of idea")), row(overall, "All kinds", "Together")]}
      caption={<>{count(overall.tested)} tests of {count(overall.recorded)} recorded; the other {count(overall.recorded - overall.tested)} could not be tested. Held means that the effect passed one of my own tests on past games. The kind is assigned by key words in the name; a name with none of them is in &ldquo;{KIND.situational}&rdquo;. Halves, seasons and repeats of one idea count separately, so the intervals are too narrow. {count(contain)} of the {count(drawn.length)} intervals by kind contain the overall share of {whole(share)}.{thin.length ? <> Too few to read, so not drawn: {thin.map(kind => `${kindName(kind.id).toLowerCase()} (${count(kind.held)} of ${count(kind.tested)})`).join(", ")}.</> : null} File: <code>mechanism_survival.json</code>, which carries no date.</>} />
    <Fold summary="The same numbers in a table">
      <PlainTable title="Tests by kind of idea" head={["Kind", "Recorded", "Could be tested", "Held", "Share", "95% interval"]}
        rows={[...drawn, ...thin].map(kind => line(kind, kindName(kind.id))).concat([line(overall, "All kinds")])} />
    </Fold>
    {held ? <p className="lc-lede lc-four">{heldCountsSentence(held)}</p> : null}
  </section>;
}
