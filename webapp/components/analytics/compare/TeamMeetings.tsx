"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { matchupScoring, nbaTeamMeetings } from "@/lib/analytics/nbaTeamMeetings";
import styles from "./TeamMeetings.module.css";

type Load = { status: "loading" | "error" } | { status: "ready"; grid: unknown };
type Props = { a?: string; b?: string; sourceHref: string };

export function TeamMeetings({ a, b, sourceHref }: Props) {
  const [source, setSource] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetch(sourceHref, { signal }).then(response => {
      if (!response.ok) throw new Error("Matchup grid unavailable");
      return response.json();
    }).then(grid => {
      if (!signal.aborted) setSource({ status: "ready", grid });
    }).catch(() => {
      if (!signal.aborted) setSource({ status: "error" });
    });
    return () => controller.abort();
  }, [sourceHref, attempt]);

  const pair = source.status === "ready" ? nbaTeamMeetings(source.grid, a, b) : null;
  const scores = pair && matchupScoring(pair);
  return <section className={styles.panel} aria-labelledby="team-meetings-title">
    <span className="compare-section-label">NBA team history{pair && ` / ${pair.a} vs ${pair.b}`}</span>
    <h2 id="team-meetings-title">Head-to-head scoring</h2>
    {source.status === "error" ? <p role="status">The matchup grid could not be loaded.{" "}
      <button type="button" onClick={() => { setSource({ status: "loading" }); setAttempt(value => value + 1); }}>
        Retry matchup
      </button></p>
      : source.status === "loading" ? <p role="status">Loading recorded meetings...</p>
      : !pair ? <p role="status">No verified meeting totals are available for this pair.</p>
      : <>
        <dl className={scores ? styles.split : undefined} aria-live="polite" aria-atomic="true">
          {scores && <>
            <div><dt>{pair.a} points per game</dt><dd>{scores.firstAverage.toFixed(2)}<small>{scores.first} points in all</small></dd></div>
            <div><dt>{pair.b} points per game</dt><dd>{scores.secondAverage.toFixed(2)}<small>{scores.second} points in all</small></dd></div>
          </>}
          <div><dt>Recorded meetings</dt><dd>{pair.games}</dd></div>
          <div><dt>Combined points per game</dt><dd>{pair.total === null ? "Unavailable" : pair.total.toFixed(2)}</dd></div>
          <div><dt>Points per game, <span>{pair.a} minus {pair.b}</span></dt>
            <dd>{pair.margin === null ? "Unavailable" : (pair.margin > 0 ? "+" : "") + pair.margin.toFixed(2)}</dd></div>
        </dl>
        <p>{scores
          ? "Team averages are derived from the published total and margin. Rounding can make the displayed averages add up to a slightly different total."
          : "The published values do not establish separate scoring averages for these teams."}</p>
        <p>Home and away games are pooled. {pair.margin === 0
          ? "The published average margin is zero. Individual scores and win counts are unavailable."
          : "The average margin cannot tell us how close individual games were."}</p>
        <p>{pair.seasons ? `The grid pools ${pair.seasons}.` : "Grid seasons unavailable."}{" "}
          {pair.cutoff ? <>The latest source game was on <time>{pair.cutoff}</time>.</> : "Grid cutoff unavailable."}{" "}
          Dates for this pair are unpublished.</p>
        <details>
          <summary>How the games were counted</summary>
          <p>For fewer than 100 meetings, each two-decimal average can correspond to at most one whole-point sum.
            We check both sums, then halve their sum and difference to get each team's points across all meetings.
            Both team totals must be whole numbers. Each average divides that team's points by recorded meetings.</p>
          <p>Each team score sums its players' box score points. Only games with exactly two teams count.
            The grid requires at least {pair.minimum} meetings. Reversing the team order keeps the same games.
            These averages make no adjustments for opponents, roster changes or recency.</p>
          <a href={sourceHref} target="_blank" rel="noreferrer">Matchup grid (JSON)</a>
          <Link href="/analytics/research/nba-matchup-profile-contrast/" prefetch={false}>Explore all pairings</Link>
        </details>
      </>}
  </section>;
}
