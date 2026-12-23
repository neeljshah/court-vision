import type { Metadata } from "next";
import Link from "next/link";
import { BlowoutTiming } from "@/components/analytics/blowout-timing/BlowoutTiming";
import { InspectorReadingTrail } from "@/components/analytics/InspectorReadingTrail";
import { Receipt } from "@/components/analytics/Receipt";
import { loadBlowoutTiming } from "@/lib/analytics/blowoutTiming.server";
import "./blowout-timing.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/blowout-timing/", {
  title: "Blowout timing",
  description: "How many recorded MLB and international soccer games had a given margin at the last recorded score, and when that margin was reached for good.",
});

export default function BlowoutTimingPage() {
  const sports = loadBlowoutTiming();
  return <div className="bt-page">
    <p className="overline">Measurement / Blowout timing</p>
    <h1>When was the final margin reached for good?</h1>
    {!sports.length ? <>
      <InspectorReadingTrail id="blowout-timing" />
      <p className="bt-lede">The published blowout dynamics artifact is not available in this build.</p>
      <Link href="/analytics/browse/">Browse published modules</Link>
    </> : <>
    <p className="bt-lede">For recorded MLB and international soccer games, this page counts how many had a margin of at least a given size at the last recorded score, and when the margin reached that size for good. It does not measure how often a lead of that size was protected. A threshold becomes permanent at the first recorded score tick from which the margin stays at or above that threshold through the last recorded score tick. This retrospective label is not predictable at the time. The artifact does not record whether that final tick is a complete final score.</p>
    <section className="bt-explanation" aria-labelledby="bt-reading">
      <h2 id="bt-reading">How to read the panels</h2>
      <p>Incidence reports the count and fraction of eligible games in which each threshold became permanent. This equals the share of games whose last recorded margin was at least that size; it is not the chance that such a lead holds. Conditional timing reports the published P25, median, and P75 clock values only for those games. A usable game has at least the published parseable-tick floor, not a verified complete score. The baseball clock is the inning number, plus 0.5 for the bottom half, so 7.5 is the bottom of the 7th; quartiles can fall between two half-innings. Rows below the published sample floor retain their counts and mask reason; incidence bars, percentages, and clock quartiles are withheld.</p>
    </section>
    <InspectorReadingTrail id="blowout-timing" />
    <BlowoutTiming sports={sports} />
    <p className="bt-source-fields">Source fields: <span className="mono">public/data/showcase/blowout_dynamics.json -&gt; sports.&lt;sport&gt;.unit, sports.&lt;sport&gt;.clock_field, sports.&lt;sport&gt;.n_games_raw, sports.&lt;sport&gt;.n_games_usable, sports.&lt;sport&gt;.min_ticks_floor, floors.min_games_per_threshold, sports.&lt;sport&gt;.thresholds[].threshold, sports.&lt;sport&gt;.thresholds[].n_games_total, sports.&lt;sport&gt;.thresholds[].n_games_decided, sports.&lt;sport&gt;.thresholds[].decided_frac_of_games, sports.&lt;sport&gt;.thresholds[].masked_below_floor, sports.&lt;sport&gt;.thresholds[].decided_clock_p25, sports.&lt;sport&gt;.thresholds[].decided_clock_median, sports.&lt;sport&gt;.thresholds[].decided_clock_p75</span>.</p>
    <div className="bt-receipt"><Receipt sourceArtifact="public/data/showcase/blowout_dynamics.json" asOf={sports[0]?.asOf} dateKind="source" label="descriptive_only" verdict="descriptive_only" /></div>
    </>}
  </div>;
}
