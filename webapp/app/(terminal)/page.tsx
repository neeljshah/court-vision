// Home (/) -- the front door (DESIGN_BRIEF section 4, DESIGN_PRINCIPLES P2.1-P2.4).
// First screen: what this is, the three pregame results in one plain line each (n and
// interval), the football tracking sample, exactly two primary actions, byline. Below it:
// contents, tour, twenty seconds of tracked players, tracking by sport, what I withdrew, what changed, then the same results as full receipt blocks, the
// forward paper series, what this is not, the in-game scoreboard and how to check.
// Figures are read from docs/evidence/CANONICAL_FIGURES.json. Build-time only; no client fetch.
import type { Metadata } from "next";
import Link from "next/link";
import { loadArtifact } from "@/lib/showcase.server";
import { loadDesk } from "@/lib/desk.server";
import { headlineFigures, verdictPhrase, CANONICAL_PATH } from "@/lib/canonicalFigures.server";
import { loadChecks } from "@/components/desk/deskExtras.server";
import { selfCheckSentence } from "@/components/methodology/selfCheck";
import { HomeResultLines, HomeVerdictRows } from "@/components/home/HomeVerdictRows";
import { HomeForwardStatus } from "@/components/home/HomeForwardStatus";
import { HomeNotClaimed } from "@/components/home/HomeNotClaimed";
import { HomeByline } from "@/components/home/HomeByline";
import { HomeTour } from "@/components/home/HomeTour";
import { HomePlayers } from "@/components/home/HomePlayers";
import { HomeTrackingSports } from "@/components/home/HomeTrackingSports";
import { matchTitle } from "@/components/home/sampleTrails.server";
import { SoccerFault } from "@/components/home/SoccerFault";
import { OnThisPage } from "@/components/home/OnThisPage";
import { HomeRecord } from "@/components/home/HomeRecord";
import { HomeScoreboard, type Scoreboard } from "@/components/home/HomeScoreboard";
import { Term } from "@/components/evidence";
import { JsonLd } from "@/components/seo/JsonLd";
import { plainDay, snapshotDates } from "@/components/shell/snapshot.server";
import { GITHUB, githubDoc } from "@/components/shell/nav";
import { basePath, pageMeta } from "@/lib/seo/meta";
import { personJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";

export const metadata: Metadata = pageMeta("/", {
  title: "Sports forecasts scored against the market, by Neel Shah",
  description:
    "NBA, MLB and soccer forecasts scored against closing prices, with losses and retractions shown, plus player tracking from TV footage.",
});

const PRIMARY =
  "inline-flex min-h-[44px] items-center border border-primary bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default function Home() {
  const figures = headlineFigures();
  const desk = loadDesk();
  const board = loadArtifact("cross_sport_scoreboard") as Scoreboard | null;
  // check_all.py's own report (components/desk/deskExtras.server): a FAIL/other row or a
  // missing as_of throws at build time rather than vanishing from the sentence.
  const checks = loadChecks();
  const asOf = figures[0]?.as_of ?? null;
  // The sentence stands only while every row's model score is the worse one (lower Brier is better).
  const noneBetter = figures.length > 0 && figures.every((f) => f.model != null && f.close != null && f.model >= f.close);
  // The published games board is a fixed export: name its capture day, never "today".
  const { modelAsOf: boardDate, deskThrough } = snapshotDates();

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6 [overflow-wrap:anywhere]">
      <JsonLd data={[websiteJsonLd(), personJsonLd()]} />
      <section aria-labelledby="home-h1" className="grid gap-x-10 gap-y-6 pt-5 sm:pt-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <h1 id="home-h1" className="text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-2xl">
            A calibrated sports forecaster that publishes its own scorecard against the market, losses and
            withdrawn numbers included.
          </h1>
          <p className="text-base leading-relaxed text-foreground" data-testid="home-plain">
            I turn NBA, MLB and soccer games into probabilities and score them against the closing price, the
            last market price before the start.
            {noneBetter ? " No model here scored better than that price." : ""}
          </p>
          <HomeResultLines figures={figures} />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Gap: my model&apos;s average squared error (Brier score) minus the closing price&apos;s. Lower is better, so a
            plus means my model is worse. In the chart, the dot is the gap and the bar its 95% interval.{asOf ? ` Measured ${plainDay(asOf)}.` : ""}{" "}
            <a href="#results" className="text-foreground underline underline-offset-2">Scores and sources</a>. <SoccerFault />
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a href={`${basePath()}/soccer-tracking/`} className={PRIMARY}>Explore football tracking</a>
            <Link href="/analytics/calibration/" className={PRIMARY}>Check the forecasts</Link>
            <Link href="/start/" className="inline-flex min-h-[44px] items-center text-sm text-foreground underline underline-offset-2">Five-minute tour</Link>
          </div>
          <HomeByline />
        </div>
        {/* Plain HTML pages in public/ (outside the router): plain <a> with the basePath. */}
        <div role="region" aria-labelledby="tracking-h">
          <h2 id="tracking-h" className="text-base font-semibold text-foreground">Football tracking from TV footage</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            A Premier League TV broadcast goes in and player positions on the pitch come out, with
            teams, shirt numbers, names and the ball. I trained every network myself.
          </p>
          <a href={`${basePath()}/soccer-tracking/`} className="mt-3 block text-sm font-semibold text-foreground underline underline-offset-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, plain file in public/ */}
            <img src={`${basePath()}/tracking/frame.svg`} width={960} height={710} className="h-auto w-full rounded-md border border-border" alt={`One frame of the football tracking output: player dots on a pitch map with shirt numbers and names, ${matchTitle()}`} />
            <span className="mt-2 block">See the map and its checks</span>
          </a>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            A work sample: the map is off in most wide shots, and how far a dot is from the player&apos;s true
            spot is not measured yet.{" "}
            <a href={`${basePath()}/tracking/`} className="text-foreground underline underline-offset-2">Tracking plan by sport</a>
          </p>
        </div>
      </section>

      <div className="mt-8">
        <OnThisPage stops={[
          { href: "#tour-h", label: "Where to start" }, { href: "#players-h", label: "Players on the map" },
          { href: "#sports-h", label: "Tracking by sport" }, { href: "#withdrew-h", label: "What I withdrew" },
          { href: "#results", label: "Results in detail" }, { href: "#scoreboard-h", label: "In-game scoreboard" },
        ]} />
      </div>

      <HomeTour />
      <HomePlayers />
      <HomeTrackingSports />
      <HomeRecord />

      <section id="results" aria-label="Pregame results in detail" className="mt-10 scroll-mt-20 space-y-3">
        <h2 className="text-lg font-semibold text-foreground" data-testid="home-h2">
          Pregame vs the devigged close:{" "}
          {figures.map(verdictPhrase).join("; ")}.
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Each row below is scored by <Term id="brier">Brier score</Term> against the{" "}
          <Term id="devigged-close">devigged close</Term> and carries its sample size, 95% interval,
          as-of date and receipt. To check a number, open its receipt or the truth source,{" "}
          <a href={githubDoc("docs/JOB_EVIDENCE_PACKET.md")} className="font-data underline underline-offset-2">docs/JOB_EVIDENCE_PACKET.md</a>.
        </p>
        <HomeVerdictRows figures={figures} />
        <HomeForwardStatus desk={desk} />
        {boardDate && deskThrough ? (
          <p className="text-sm leading-relaxed text-muted-foreground" data-testid="frozen-export">
            The forecast and paper desk pages are a frozen export: the paper record ends on {plainDay(deskThrough)} and
            the game board was captured on {plainDay(boardDate)}. Work since then is in the{" "}
            <a href={GITHUB} className="underline underline-offset-2">repository</a>.
          </p>
        ) : null}
        <HomeNotClaimed asOf={desk?.date ?? asOf} />
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/evidence/" className="inline-flex min-h-[44px] items-center text-sm text-foreground underline underline-offset-2">Read the evidence</Link>
          <Link href="/games/" className="inline-flex min-h-[44px] items-center text-sm text-foreground underline underline-offset-2">{boardDate ? `See the archived game board (${boardDate})` : "See the game board"}</Link>
        </div>
      </section>

      <HomeScoreboard board={board} />

      <p className="mt-8 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        How to check: the headline figures are read from <a href={githubDoc(CANONICAL_PATH)} className="font-data underline underline-offset-2">{CANONICAL_PATH}</a> (recompute memo{" "}
        <a href={githubDoc("docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md")} className="font-data underline underline-offset-2">docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md</a>). Run the self-checks behind the
        scoreboard with{" "}
        <span className="font-data">python scripts/platformkit/analytics_showcase/check_all.py</span>{" "}
        ({checks
          ? `module self-checks: ${selfCheckSentence(checks)}; report as of ${checks.asOf}`
          : "check report not present on this clone"}). Truth source:{" "}
        <span className="font-data">docs/JOB_EVIDENCE_PACKET.md</span>.
      </p>
    </div>
  );
}
