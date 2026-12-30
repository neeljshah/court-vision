import type { Metadata } from "next";
import Link from "next/link";
import { BlowoutTiming } from "@/components/analytics/blowout-timing/BlowoutTiming";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { Receipt } from "@/components/analytics/Receipt";
import { loadBlowoutTiming } from "@/lib/analytics/blowoutTiming.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { count, pct, sportName, wilson95 } from "@/components/charts/answerMath";
import "./blowout-timing.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/blowout-timing/", {
  title: "Blowout timing",
  description: "How many recorded MLB and international soccer games had a given margin at the last recorded score, and when that margin was reached for good.",
});

export default function BlowoutTimingPage() {
  const sports = loadBlowoutTiming();
  const answers = sports.flatMap(({ sport, unit, clockField, thresholds }) => {
    const first = thresholds.find((row) => !row.masked && row.incidence !== null && row.median !== null);
    const interval = first ? wilson95(first.nGamesDecided, first.nGamesTotal) : null;
    return first && interval ? [{ sport, unit: first.threshold === 1 ? unit.replace(/s$/, "") : unit, clockField, first, interval }] : [];
  });
  return <div className="bt-page">
    <p className="overline">Measurement / When leads became final</p>
    <h1>When was the final margin reached for good?</h1>
    {!sports.length ? <>
      <InspectorReadingTrail id="blowout-timing" />
      <p className="bt-lede">The published blowout dynamics artifact is not available in this build.</p>
      <Link href="/analytics/browse/">Browse published modules</Link>
    </> : <>
    <PageAnswer
      question="How often did a game end with a clear lead, and when was that lead reached for good?"
      answer={<>{answers.map(({ sport, unit, clockField, first }) => `${sportName(sport)}: ${count(first.nGamesDecided)} of ${count(first.nGamesTotal)} games (${pct(first.incidence!)}) had a margin of at least ${first.threshold} ${unit} at the last recorded score. In half of those games it was there for good by ${clockField} ${first.median}.`).join(" ")}</>}
      sample={<>{answers.map(({ sport, interval }) => `${sportName(sport)} share, 95% interval ${pct(interval[0])} to ${pct(interval[1])}`).join("; ")} (Wilson interval, worked out on this page from the game counts). No interval is published for the timing.</>}
      notShown={<>The chance that a lead holds. Leads that were lost are not counted here, and the label is only known after the game.</>}
    />
    <p className="bt-lede">For recorded MLB and international soccer games, this page counts how many had a margin of at least a given size at the last recorded score, and when the margin reached that size for good. A threshold becomes permanent at the first recorded score tick from which the margin stays at or above that threshold through the last recorded score tick. The data file does not record whether that final tick is a complete final score.</p>
    <section className="bt-explanation" aria-labelledby="bt-reading">
      <h2 id="bt-reading">How to read the panels</h2>
      <p>Incidence is the number and share of games in which each margin became permanent. This equals the share of games whose last recorded margin was at least that size; it is not the chance that such a lead holds. Conditional timing covers only those games: a quarter of them had the margin for good by the P25 time, half by the median, and three quarters by P75. A usable game has enough readable score records; that is not proof that the last one is the final score. The baseball clock is the inning number, plus 0.5 for the bottom half, so 7.5 is the bottom of the 7th; quartiles can fall between two half-innings. Rows with too few games keep their counts, but their bars, percentages and times are left out.</p>
    </section>
    <InspectorReadingTrail id="blowout-timing" />
    <BlowoutTiming sports={sports} />
    <p className="bt-source-fields">Source fields: <span className="mono">public/data/showcase/blowout_dynamics.json -&gt; sports.&lt;sport&gt;.unit, sports.&lt;sport&gt;.clock_field, sports.&lt;sport&gt;.n_games_raw, sports.&lt;sport&gt;.n_games_usable, sports.&lt;sport&gt;.min_ticks_floor, floors.min_games_per_threshold, sports.&lt;sport&gt;.thresholds[].threshold, sports.&lt;sport&gt;.thresholds[].n_games_total, sports.&lt;sport&gt;.thresholds[].n_games_decided, sports.&lt;sport&gt;.thresholds[].decided_frac_of_games, sports.&lt;sport&gt;.thresholds[].masked_below_floor, sports.&lt;sport&gt;.thresholds[].decided_clock_p25, sports.&lt;sport&gt;.thresholds[].decided_clock_median, sports.&lt;sport&gt;.thresholds[].decided_clock_p75</span>.</p>
    <div className="bt-receipt"><Receipt sourceArtifact="public/data/showcase/blowout_dynamics.json" asOf={sports[0]?.asOf} dateKind="source" label="descriptive_only" verdict="descriptive_only" /></div>
    </>}
  </div>;
}
