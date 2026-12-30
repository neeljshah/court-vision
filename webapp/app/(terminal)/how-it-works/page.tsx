// How it works (/how-it-works) -- the in-depth, honest "how the AI works" page.
//
// The chain as a drawing, where the forecasts stand (gap charts), one forecast checked end to
// end, then four parts, all honest, no $ field, no fabricated edge:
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
import { ChainDiagram } from "@/components/explain/ChainDiagram";
import { HoldoutChart } from "@/components/explain/HoldoutChart";
import { GapChart, type GapChartRow } from "@/components/home/GapChart";
import { OnThisPage } from "@/components/home/OnThisPage";
import { plainVerdict, rowNote } from "@/components/home/HomeVerdictRows";
import { figure, headlineFigures, type CanonicalFigure } from "@/lib/canonicalFigures.server";
import { loadArtifact } from "@/lib/showcase.server";
import { FIGURES } from "@/lib/figures";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { githubDoc } from "@/components/shell/nav";
import { isSnapshotMode } from "@/lib/fetchHonest";

export const metadata: Metadata = pageMeta("/how-it-works/", {
  title: "How it works",
  description:
    "How CourtVision works: from data to forecasts, and the validation that rejects " +
    "most candidate signals. Calibration, not a market edge.",
});

const SPORT: Record<string, string> = { mlb: "MLB", nba: "NBA", soccer: "Soccer", soccer_intl: "International soccer" };
const LIVE_KEYS = ["mlb_ingame_vs_kalshi_mid", "soccer_ingame_vs_kalshi_mid"];

type Repaired = { market_types?: Record<string, { n_files?: number; model_brier?: number; market_brier?: number }> };
/** The in-game scores after the data repair; the artifact carries no paired interval. */
function repaired(): string {
  const t = (loadArtifact("calibration_by_market_type") as Repaired | null)?.market_types;
  const one = (key: string) => {
    const r = t?.[key];
    if (!r?.n_files || r.model_brier == null || r.market_brier == null) throw new Error(`how-it-works: calibration_by_market_type has no ${key} row`);
    return `${r.n_files} games, my model ${r.model_brier.toFixed(4)} and the price ${r.market_brier.toFixed(4)}`;
  };
  return `MLB, ${one("mlb_moneyline")}; international soccer, ${one("soccer_match")}`;
}

const chartRow = (f: CanonicalFigure, words: string): GapChartRow => ({
  key: f.key, gap: f.gap, ci95: f.ci95, label: SPORT[f.sport] ?? f.sport, note: `${f.n?.toLocaleString("en-US") ?? "--"} games, ${words}`,
});

export default function HowItWorksPage() {
  const pregame = headlineFigures();
  const live = LIVE_KEYS.map((k) => figure(k)).filter((f): f is CanonicalFigure => f != null);
  if (live.length !== LIVE_KEYS.length) throw new Error("how-it-works: an in-game figure is missing from CANONICAL_FIGURES.json");
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-6 sm:px-6">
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
            the bookmaker&apos;s margin removed) on MLB moneyline and soccer O/U 2.5 (provisional). The NBA sample is too small to tell.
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

      <OnThisPage stops={[
        { href: "#chain-h", label: "The chain" }, { href: "#stand-h", label: "Where the forecasts stand" },
        { href: "#holdout-h", label: "One forecast checked" }, { href: "#stages", label: "Each stage" },
        { href: "#checks", label: "The eight checks" }, { href: "#findings", label: "What the tests found" },
      ]} />

      <ChainDiagram purgeHours={FIGURES.walkforward_purge_hours.value} embargoDays={FIGURES.walkforward_embargo_days.value}
        games={pregame.reduce((sum, f) => sum + (f.n ?? 0), 0)}
        noneBetter={pregame.every((f) => f.model != null && f.close != null && f.model >= f.close)} />

      <section aria-labelledby="stand-h">
        <h2 id="stand-h" className="scroll-mt-20 text-lg font-semibold text-foreground">Where the forecasts stand</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <GapChart title="Before the game: behind on two markets, too few NBA games to tell"
            rows={pregame.map((f) => chartRow(f, [plainVerdict(f), rowNote(f)?.replace(/^./, (c) => c.toLowerCase())].filter(Boolean).join("; ")))}
            caption={<>Winner for MLB and NBA, over or under 2.5 goals for soccer. Measured {pregame[0].as_of}. Why the soccer row is
              provisional: <a href={githubDoc("docs/KNOWN_LIMITATIONS.md")} className="text-foreground underline underline-offset-2">Known limitations</a>.</>} />
          <GapChart title="During the game: the first measurements, made before I repaired the data" market="live price"
            rows={live.map((f) => chartRow(f, f.sport === "soccer_intl" ? "not re-established since the repair" : "behind the live price; the verdict held after the repair"))}
            caption={`Win probability against the Kalshi price at the same moments. Measured ${live[0].as_of}, before the data repair described above, so the bars do not describe the repaired files. Brier scores on those files: ${repaired()}. That file carries no interval. The two charts use different scales.`} />
        </div>
      </section>

      <HoldoutChart />
      <WhatAmILookingAt />
      <div id="stages" className="scroll-mt-20"><FunnelDetail /></div>
      <div id="checks" className="scroll-mt-20"><ValidationDiscipline /></div>
      <div id="findings" className="scroll-mt-20"><HonestFindings /></div>
      <SelfImproveExplainer />

      <p className="border border-warning/30 bg-warning/5 px-4 py-3 text-center text-[11px] leading-relaxed text-muted-foreground">
        <span className="font-semibold uppercase tracking-wider text-warning">
          Calibration, not a market edge.
        </span>{" "}
        {HONEST_DISCLAIMER}
      </p>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/games"
          className="bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
        >
          {isSnapshotMode ? "Explore the Games snapshot" : "See it on live Games"}
        </Link>
        <Link
          href="/evidence/"
          className="border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
        >
          Read the evidence
        </Link>
      </div>
    </div>
  );
}
