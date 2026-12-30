// How it works (/how-it-works) -- the in-depth, honest "how the AI works" page.
//
// Four parts, all honest, no $ field, no fabricated edge:
//   (a) the FULL funnel DATA -> SIGNALS -> MODELS -> ENGINES -> ONE PREDICTION ->
//       INTELLIGENCE, with what each stage IS (FunnelDetail).
//   (b) the VALIDATION DISCIPLINE explained visually -- 8 stacked controls and
//       why most signals honestly REJECT and that's success (ValidationDiscipline).
//   (c) the HONEST FINDINGS: the depth plateau per sport, the CONFIRMED soccer
//       corners CALIBRATION survivor (HonestFindings, from the
//       on-disk gate verdict artifacts).
//   (d) the self-improve ratchet as READY-but-INERT, human-gated (SelfImproveExplainer).
//
// HONESTY RAILS: everything is CALIBRATION, not a market edge; vs_close UNPROVEN;
// markets are efficient; CLV is the only honest yardstick; real-money default-DENY;
// paper mode only; local only. Live status is fetched from real endpoints; the
// narrative is the documented honest framing -- no number is invented here.

import Link from "next/link";
import { HONEST_DISCLAIMER, PRODUCT_NAME } from "@/lib/api";
import { WhatAmILookingAt } from "@/components/explain/WhatAmILookingAt";
import { FunnelDetail } from "@/components/explain/FunnelDetail";
import { ValidationDiscipline } from "@/components/explain/ValidationDiscipline";
import { HonestFindings } from "@/components/explain/HonestFindings";
import { SelfImproveExplainer } from "@/components/explain/SelfImproveExplainer";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { isSnapshotMode } from "@/lib/fetchHonest";

export const metadata: Metadata = pageMeta("/how-it-works/", {
  title: "How it works",
  description:
    "How CourtVision works: from data to forecasts, and the validation that rejects " +
    "most candidate signals. Calibration, not a market edge.",
});

export default function HowItWorksPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-10 p-6">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
          how it works
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          How {PRODUCT_NAME} works
        </h1>
        <p className="mt-2 text-base leading-relaxed text-foreground">
          One pipeline turns raw game data into one probability forecast per market, then checks
          every stage again. No model here scored better than the closing price. No dollar edge is claimed.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground" data-testid="results-in-words">
          <li>
            <b className="text-foreground">Before the game:</b> the model trails the devigged close (the last price, with
            the bookmaker&apos;s margin removed) on MLB moneyline and soccer O/U 2.5. The NBA sample is too small to tell.
          </li>
          <li>
            <b className="text-foreground">During the game:</b> the model scored behind the live Kalshi price on MLB and
            international soccer. That was measured before a repair of how games and prices were matched: the
            MLB verdict survived two repairs, the soccer verdict has not been re-established.
          </li>
          <li>
            <b className="text-foreground">What did help:</b> using the state of the game improves calibration against my own
            fixed pregame forecast, not against the live market.
          </li>
        </ul>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The forecasting engine, its API server and its MCP server are private and are not in the public
          repository, which holds this site, the documentation, the evidence and the evaluation code.
        </p>
      </header>

      <WhatAmILookingAt />
      <FunnelDetail />
      <ValidationDiscipline />
      <HonestFindings />
      <SelfImproveExplainer />

      <p className="rounded-md border border-warning/30 bg-warning/5 px-4 py-3 text-center text-[11px] leading-relaxed text-muted-foreground">
        <span className="font-semibold uppercase tracking-wider text-warning">
          Calibration, not a market edge.
        </span>{" "}
        {HONEST_DISCLAIMER}
      </p>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/games"
          className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
        >
          {isSnapshotMode ? "Explore the Games snapshot" : "See it on live Games"}
        </Link>
        <Link
          href="/evidence/"
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
        >
          Read the evidence
        </Link>
      </div>
    </div>
  );
}
