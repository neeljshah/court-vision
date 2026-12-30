// /desk/model-cards (dir not "models": .gitignore models/) -- one card per sport: how the pregame anchor is built, which
// in-game arms quote live, whether a daily fit exists, and the canonical
// calibration figures with their as_of and source path. Build-time read.

import Link from "next/link";
import { loadDesk, refusalsFor, fmt } from "@/lib/desk.server";
import { DeskShell, NotAvailable, Section, T } from "@/components/desk/DeskShell";
import { IntervalGroup } from "@/components/depth/IntervalGroup";
import { OnThisPage } from "@/components/depth/OnThisPage";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/desk/model-cards/", {
  title: "Desk models",
  description: "Paper only: how each sport's pregame and in-game models work, with calibration figures.",
});

/** Figures with a known fault that is not rerun yet (README.md, "Results"): key -> the reason, printed on the card. */
const PROVISIONAL: Record<string, string> = {
  soccer_ou25_pregame_vs_close: "Provisional: a fault found on 2026-12-27 let a forecast use results of matches played earlier on the same day. The corrected run is not published yet.",
};

/** The verdict code in plain words; a code with no entry prints alone. */
function verdictWords(verdict?: string | null, ci?: [number, number] | null): string {
  if (verdict === "TRAILS_CLOSE") return " (the model scored worse than the closing price)";
  if (verdict === "MATCHES_CLOSE" && ci && ci[0] <= 0 && ci[1] >= 0) return " (cannot tell: the interval includes zero)";
  if (verdict === "BEHIND") return " (the model scored worse than the live Kalshi price)";
  return "";
}

export default function DeskModelsPage() {
  const desk = loadDesk();
  const m = desk?.models ?? null;
  const compared = (m?.cards ?? []).flatMap((c) => c.figures
    .filter((f) => f.metric === "Brier" && f.gap != null && f.ci95 && f.n != null)
    .map((f) => ({ label: `${c.sport} ${f.market ?? f.key}${f.devig ? ` (${f.devig} margin removal)` : ""}${PROVISIONAL[f.key] ? ", provisional" : ""}`, n: f.n!, delta: f.gap!, lo: f.ci95![0], hi: f.ci95![1] })))
    .map((row, index) => ({ ...row, index }));

  return (
    <DeskShell desk={desk} title="How the models work" active="/desk/model-cards">
      <OnThisPage links={[["comparisons", "The comparisons as a chart"], ["arms", "Scoreboard arms"],
        ...(m?.cards ?? []).map((c) => [`card-${c.sport}`, `${c.sport} card`] as const)]} />

      <Section id="comparisons" title={`The ${compared.length} comparisons on these cards`} asOf={m?.canonical_as_of} source={m?.canonical_source}>
        {compared.length ? (
          <IntervalGroup title="Brier" rows={compared} digits={4}
            limit="Moneyline and O/U rows are pregame, against the closing price; in-play rows are against the live Kalshi price at the same moment. The two NBA moneyline rows are the same games with the bookmaker's margin removed in two ways. The in-play rows come from recorded ticks that later failed the project's join-integrity check. The soccer O/U 2.5 row is provisional: a fault found on 2026-12-27 let a forecast use results from earlier the same day, and the corrected run is not published yet." />
        ) : <NotAvailable refusals={refusalsFor(desk, "models")} />}
        <p className="px-3 pb-3 text-xs text-muted-foreground">
          More comparisons, from July 2026, are on the <Link href="/receipts/" className="underline">receipts page</Link>.
        </p>
      </Section>

      <Section id="arms" title="Scoreboard arms (scored on every tick against the outcome)" asOf={m?.canonical_as_of}>
        {m ? (
          <T head={["arm", "what it is"]} rows={Object.entries(m.scoreboard_arms).map(([a, w]) => [a, w])} />
        ) : <NotAvailable refusals={refusalsFor(desk, "models")} />}
      </Section>

      {m ? m.cards.map((c) => (
        <Section key={c.sport} id={`card-${c.sport}`} title={`${c.sport} model card`} asOf={m.canonical_as_of} source={m.canonical_source}>
          <div className="flex flex-col gap-2 px-3 py-2 text-[12px]">
            <p><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">pregame</span> <span className="text-muted-foreground">{c.pregame}</span></p>
            <p><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">in-game daily fit</span>{" "}
              <span className="text-muted-foreground">{c.daily_fit ? "yes" : "no"}: {c.fit_note}</span></p>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">live paper quote arms</span>
              {c.ingame_live_arms ? (
                <ul className="list-disc pl-5 text-muted-foreground">
                  {c.ingame_live_arms.map((a) => <li key={a.arm}><span className="font-data">{a.arm}</span>: {a.what?.replace(/ \(S\d+\)/g, "") ?? "-"}</li>)}
                </ul>
              ) : <NotAvailable refusals={refusalsFor(desk, "ingame.sport_arms")} />}
            </div>
          </div>
          {c.figures.length ? (
            <T head={["figure", "metric", "model", "reference", "gap", "95% CI", "n", "verdict", "as of", ""]}
              rows={c.figures.map((f) => [f.market ?? f.key, f.metric ?? "-", fmt(f.model ?? null),
                fmt(f.close ?? null), fmt(f.gap ?? null), f.ci95 ? `[${f.ci95[0]}, ${f.ci95[1]}]` : "-",
                f.n ?? "-", `${f.verdict ?? "-"}${verdictWords(f.verdict, f.ci95)}`, f.as_of ?? "-",
                f.source ? <ReceiptChip key="r" sourceArtifact={f.source} asOf={f.as_of ?? null}
                  verified="descriptive_only" verdict={f.verdict ?? null} /> : "-"])} />
          ) : (
            <p className="px-3 py-2 text-xs text-muted-foreground" data-testid="no-figure">
              No score to show: this sport has no published comparison with the closing price (none in
              CANONICAL_FIGURES.json), so nothing is claimed for it.
            </p>
          )}
          {c.figures.map((f) => f.licenses ? (
            <p key={f.key} className="px-3 pb-2 text-[12px] text-faint">{f.licenses} (source {f.source}){PROVISIONAL[f.key] ? ` ${PROVISIONAL[f.key]}` : ""}</p>
          ) : null)}
        </Section>
      )) : (
        <Section title="Model cards"><NotAvailable refusals={refusalsFor(desk, "models")} /></Section>
      )}
    </DeskShell>
  );
}
