// Home (/) -- Today's front door, built to the first-screen contract (DESIGN_BRIEF section 4,
// DESIGN_PRINCIPLES P2.1-P2.4): sentence; plain-words verdict; how to check (scoring rule and
// reference as Term tooltips); packet headline verdicts (largest n first) read from
// docs/evidence/CANONICAL_FIGURES.json; forward paper series status with the last night's
// receipt; what this is not; exactly two primary actions; byline. Below the fold: the in-game
// scoreboard sorted by n and the reproduce line. Build-time only; no client fetch.
import type { Metadata } from "next";
import Link from "next/link";
import { loadArtifact } from "@/lib/showcase.server";
import { loadDesk } from "@/lib/desk.server";
import { headlineFigures, CANONICAL_PATH } from "@/lib/canonicalFigures.server";
import { loadChecks } from "@/components/desk/deskExtras.server";
import { selfCheckSentence } from "@/components/methodology/selfCheck";
import { VERDICT_QUALIFIER, type PacketVerdict } from "@/lib/packetVerdicts";
import { HomeVerdictRows } from "@/components/home/HomeVerdictRows";
import { HomeForwardStatus } from "@/components/home/HomeForwardStatus";
import { HomeNotClaimed } from "@/components/home/HomeNotClaimed";
import { HomeByline } from "@/components/home/HomeByline";
import { HomeScoreboard, type Scoreboard } from "@/components/home/HomeScoreboard";
import { Term } from "@/components/evidence";
import { JsonLd } from "@/components/seo/JsonLd";
import { snapshotDates } from "@/components/shell/snapshot.server";
import { githubDoc } from "@/components/shell/nav";
import { basePath, pageMeta } from "@/lib/seo/meta";
import { personJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";

export const metadata: Metadata = pageMeta("/", {
  title: "Calibrated sports forecasts, scored in public",
  description:
    "A calibrated sports forecaster that publishes its own scorecard against the market, including losses, nulls and retractions.",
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
  // The published games board is a fixed export: name its capture day, never "today".
  const boardDate = snapshotDates().modelAsOf;

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6 [overflow-wrap:anywhere]">
      <JsonLd data={[websiteJsonLd(), personJsonLd()]} />
      <section aria-labelledby="home-h1" className="space-y-3 pt-5 sm:pt-8">
        <h1 id="home-h1" className="max-w-3xl text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-2xl">
          A calibrated sports forecaster that publishes its own scorecard against the market,
          including losses, nulls and retractions.
        </h1>
        <h2 className="text-sm font-semibold text-foreground" data-testid="home-h2">
          Pregame vs the devigged close:{" "}
          {figures.map((f) => {
            const q = VERDICT_QUALIFIER[f.verdict as PacketVerdict];
            const words = f.verdict === "TRAILS_CLOSE" ? "trails the close"
              : f.verdict === "MATCHES_CLOSE" && f.ci95 && f.ci95[0] <= 0 && f.ci95[1] >= 0 ? "cannot tell (interval includes zero; underpowered)"
              : `${f.verdict}${q ? ` (${q})` : ""}`;
            return `${f.sport === "soccer" ? "Soccer" : f.sport.toUpperCase()} ${f.market} ${words}`;
          }).join("; ")}.
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Each row below is scored by <Term id="brier">Brier score</Term> against the{" "}
          <Term id="devigged-close">devigged close</Term> and carries its sample size, 95% interval,
          as-of date and receipt. To check a number, open its receipt or the truth source,{" "}
          <a href={githubDoc("docs/JOB_EVIDENCE_PACKET.md")} className="font-data underline underline-offset-2">docs/JOB_EVIDENCE_PACKET.md</a>.
        </p>
        <HomeVerdictRows figures={figures} />
        <HomeForwardStatus desk={desk} />
        <HomeNotClaimed asOf={desk?.date ?? asOf} />
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/evidence/" className={PRIMARY}>Read the evidence</Link>
          <Link href="/games/" className={PRIMARY}>{boardDate ? `See the archived game board (${boardDate})` : "See the game board"}</Link>
        </div>
        <HomeByline />
      </section>

      <HomeScoreboard board={board} />

      {/* Plain HTML pages in public/ (outside the router): plain <a> with the basePath. */}
      <section aria-labelledby="tracking-h" className="mt-10">
        <h2 id="tracking-h" className="microlabel">Football tracking from TV footage</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          A broadcast goes in and player positions on the pitch come out, with teams, shirt numbers,
          names and the ball. Work sample, with its checks and its limits.
        </p>
        <a href={`${basePath()}/soccer-tracking/`} className="mt-3 block max-w-xl">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, plain file in public/ */}
          <img src={`${basePath()}/tracking/frame.svg`} width={960} height={710} loading="lazy" className="h-auto w-full rounded-md border border-border" alt="One frame of the football tracking output: player dots on a pitch map with shirt numbers and names, Man United 1-6 Man City" />
        </a>
        <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
          <a href={`${basePath()}/soccer-tracking/`} className="font-semibold text-foreground underline underline-offset-2">Football tracking page</a>
          <a href={`${basePath()}/tracking/`} className="text-foreground underline underline-offset-2">Tracking plan by sport</a>
        </p>
      </section>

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
