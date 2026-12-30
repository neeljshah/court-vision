import type { Metadata } from "next";
import Link from "next/link";
import { BlowoutDepth, type BlowoutSource } from "@/components/analytics/blowout-timing/BlowoutDepth";
import { BlowoutTiming } from "@/components/analytics/blowout-timing/BlowoutTiming";
import { LeadGrid, type LeadSource } from "@/components/analytics/blowout-timing/LeadGrid";
import { FigureBand, PageContents } from "@/components/analytics/novel/RowPlot";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { Receipt } from "@/components/analytics/Receipt";
import { snapshot } from "@/lib/analytics/labHelpers";
import { loadBlowoutTiming } from "@/lib/analytics/blowoutTiming.server";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { count, pct, sportInText, sportName, wilson95 } from "@/components/charts/answerMath";
import "./blowout-timing.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/blowout-timing/", {
  title: "Blowout timing",
  description: "When MLB and international soccer games reached a margin for good, and how often a home lead held in the NBA, by size and minutes left.",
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
    <FigureBand items={answers.map(({ sport, unit, clockField, first, interval }) => ({ value: pct(first.incidence!), share: first.incidence!, date: sports[0].asOf,
      text: `of ${sportInText(sport)} games had a margin of at least ${first.threshold} ${unit} at the last recorded score; half of those had it for good by ${clockField} ${first.median}`,
      sample: `${count(first.nGamesDecided)} of ${count(first.nGamesTotal)} games, 95% interval ${pct(interval[0])} to ${pct(interval[1])}` }))} />
    <PageAnswer
      question="How often did a game end with a clear margin, and when did the margin reach that size for good?"
      answer={<>{answers.map(({ sport, unit, clockField, first }) => `${sportName(sport)}: ${count(first.nGamesDecided)} of ${count(first.nGamesTotal)} games (${pct(first.incidence!)}) had a margin of at least ${first.threshold} ${unit} at the last recorded score. In half of those games it was there for good by ${clockField} ${first.median}.`).join(" ")}</>}
      sample={<>{answers.map(({ sport, interval }) => `${sportName(sport)} share, 95% interval ${pct(interval[0])} to ${pct(interval[1])}`).join("; ")} (Wilson interval, worked out on this page from the game counts). No interval is published for the timing.</>}
      notShown={<>The chance that a baseball or soccer lead holds: leads that were lost are not counted here, and the label is only known after the game. For the NBA alone, <a href="#nba-leads">the grid below</a> gives how often a home lead ended in a win.</>}
    />
    <PageContents items={[["margins", "Last margins"], ["clock-share", "Share of the game gone"], ["nba-leads", "NBA: how often a lead held"], ["bt-reading", "How to read the panels"], ["bt-panels", "Every threshold"]]} />
    <p className="bt-lede">For recorded MLB and international soccer games, this page counts how many had a margin of at least a given size at the last recorded score, and when the margin reached that size for good. A threshold becomes permanent at the first recorded score tick from which the margin stays at or above that threshold through the last recorded score tick. The data file does not record whether that final tick is a complete final score. {sports.flatMap((sport) => sport.nGamesRaw !== null && sport.nGamesUsable !== null ? [`${sportName(sport.sport)}: ${count(sport.nGamesUsable)} of ${count(sport.nGamesRaw)} recorded games are used, those with at least ${count(sport.minTicksFloor)} readable score records.`] : []).join(" ")}</p>
    <BlowoutDepth sports={sports} source={snapshot<BlowoutSource>("blowout_dynamics")} />
    <LeadGrid source={snapshot<LeadSource>("comeback_atlas")} />
    <section className="bt-explanation" aria-labelledby="bt-reading">
      <h2 id="bt-reading">How to read the panels</h2>
      <p>The first panel gives the number and share of games whose last recorded margin was at least that size. It is not the chance that such a lead holds. The second panel covers only those games. It lists three times: a quarter of the games had the margin for good by the first (P25), half by the second (the median) and three quarters by the third (P75). A usable game has enough readable score records; that is not proof that the last one is the final score. The baseball clock is the inning number, plus 0.5 for the bottom half, so 7.5 is the bottom of the 7th; quartiles can fall between two half-innings. Rows with too few games keep their counts, but their bars, percentages and times are left out.</p>
    </section>
    <InspectorReadingTrail id="blowout-timing" />
    <div id="bt-panels"><BlowoutTiming sports={sports} /></div>
    <p className="bt-source-fields">Source fields: <span className="mono">public/data/showcase/blowout_dynamics.json -&gt; sports.&lt;sport&gt;.unit, sports.&lt;sport&gt;.clock_field, sports.&lt;sport&gt;.n_games_raw, sports.&lt;sport&gt;.n_games_usable, sports.&lt;sport&gt;.min_ticks_floor, floors.min_games_per_threshold, sports.&lt;sport&gt;.thresholds[].threshold, sports.&lt;sport&gt;.thresholds[].n_games_total, sports.&lt;sport&gt;.thresholds[].n_games_decided, sports.&lt;sport&gt;.thresholds[].decided_frac_of_games, sports.&lt;sport&gt;.thresholds[].masked_below_floor, sports.&lt;sport&gt;.thresholds[].decided_clock_p25, sports.&lt;sport&gt;.thresholds[].decided_clock_median, sports.&lt;sport&gt;.thresholds[].decided_clock_p75, sports.&lt;sport&gt;.thresholds[].decided_clock_mean, sports.&lt;sport&gt;.thresholds[].decided_clockfrac_p25, decided_clockfrac_median, decided_clockfrac_p75</span>.</p>
    <div className="bt-receipt"><Receipt sourceArtifact="public/data/showcase/blowout_dynamics.json" asOf={sports[0]?.asOf} dateKind="source" label="descriptive_only" verdict="descriptive_only" /></div>
    </>}
  </div>;
}
