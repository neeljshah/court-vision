// caught.tsx -- what each method entry has actually stopped or changed, one line per rule. Figures
// come from lib/figures.ts, the recorded gate verdicts and the public join audit
// (public/data/audits/mlb-ingame-integrity.json). A rule that caught nothing says so.
import type { ReactNode } from "react";
import { GATE_VERDICTS, countByVerdict } from "@/components/explain/gateVerdicts";
import { FigureValue } from "@/components/evidence";
import { SoccerFault } from "@/components/home/SoccerFault";
import { FIGURES } from "@/lib/figures";
import audit from "@/public/data/audits/mlb-ingame-integrity.json";
import repair from "@/public/data/audits/mlb-ingame-regeneration.json";

const n = (v: number) => v.toLocaleString("en-US");
const NBA = FIGURES.nba_ml_pregame_vs_close_shin;
const V = (p: { k: "nba_ml_pregame_vs_close_shin" | "nba_ml_pregame_vs_close_proportional"; field: "gap" | "mde" }) =>
  <FigureValue asOf={false} receipt={false} k={p.k} field={p.field} />;

export const JOIN = audit.per_sport.mlb;
const KEPT = repair.segmentation.per_sport.mlb;
export const JOIN_AUDIT_DAY = audit.measured_on;

export const CAUGHT: Record<string, ReactNode> = {
  devig: (
    <>No verdict changed. The NBA gap is <V k="nba_ml_pregame_vs_close_proportional" field="gap" /> with one method
      and <V k="nba_ml_pregame_vs_close_shin" field="gap" /> with the other, and both intervals include zero.</>
  ),
  "walk-forward": (
    <>A win-probability figure of mine for the end of the third quarter. It had seen fourth-quarter data, so I withdrew it.
      It is in the <a href="#do-not-claim" className="text-primary underline underline-offset-2">list of withdrawn figures</a>.
      It did not stop one fault. <SoccerFault /></>
  ),
  truncation: <>No published figure. I have no record of a number on this site that this test stopped.</>,
  "two-corpus": (
    <>Of {GATE_VERDICTS.length} extra layers of data I listed, {GATE_VERDICTS.length - countByVerdict("BLOCKED")} were
      tested: {countByVerdict("REJECT")} were rejected and {countByVerdict("SHIP")} passed the two-corpus check. That one is not
      counted as passing the multiple-testing control, and it is not added to any forecast. The other {countByVerdict("BLOCKED")} was
      not tested, for lack of data.</>
  ),
  paired: NBA.gap < NBA.mde ? (
    <>The claim that my NBA forecast is level with the close. The gap is <V k="nba_ml_pregame_vs_close_shin" field="gap" />,
      and this sample can only resolve one of about <V k="nba_ml_pregame_vs_close_shin" field="mde" />.</>
  ) : <>Nothing recorded.</>,
  "in-game": (
    <>{n(JOIN.mixed_files)} of {n(JOIN.files)} stored MLB games held prices from more than one real game,
      and {n(JOIN.mismatched_ticks)} of {n(JOIN.ticks)} price moments carried another game&apos;s result. I split
      the files by real game and could keep {n(KEPT.files_kept)} of {n(KEPT.files_in)}.</>
  ),
  forward: (
    <>Its own record: {FIGURES.forward_window_counts.qualified_of_judged} judged games qualified
      through {FIGURES.forward_window_counts.window_end}, so there is no forward verdict to print.</>
  ),
};

/** Plain names for the summaries the audit still lists as built from the first version. */
const STALE: Record<string, string> = {
  novel_overreaction_harvest_gap: "the overreaction gap",
  ess_ledger: "the effective sample size ledger",
};
const UNDER_REVIEW = audit.derived_artifacts_under_review.map((a) => `${STALE[a.artifact] ?? "a summary"} (${a.artifact})`);

/** Two shares drawn as bars: how much of the stored MLB in-game data the join check rejected. */
export function JoinAudit() {
  const rows = [
    { label: "Stored games that mixed two or more real games", part: JOIN.mixed_files, all: JOIN.files },
    { label: "Price moments joined to another game's result", part: JOIN.mismatched_ticks, all: JOIN.ticks },
  ];
  return (
    <figure className="m-0 p-4" data-testid="join-audit">
      <h3 className="m-0 text-base font-semibold text-foreground">
        {JOIN.mixed_files * 2 > JOIN.files ? "More than half" : "Part"} of my stored MLB in-game files were mixed up
      </h3>
      <ul className="m-0 mt-3 grid list-none gap-4 p-0">
        {rows.map((r) => (
          <li key={r.label} className="text-sm text-muted-foreground">
            <span className="flex flex-wrap justify-between gap-x-3">
              <span className="text-foreground">{r.label}</span>
              <span className="font-data text-xs">{n(r.part)} of {n(r.all)} ({((100 * r.part) / r.all).toFixed(0)}%)</span>
            </span>
            <span aria-hidden className="mt-1 block h-3 bg-surface-3">
              <span className="block h-full bg-danger" style={{ width: `${(100 * r.part) / r.all}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-3 text-xs leading-relaxed text-muted-foreground">
        What I found when I checked my own in-game data on {audit.measured_on}: {n(JOIN.files)} stored MLB games. After
        splitting them I kept {n(KEPT.files_kept)} and set {n(KEPT.files_quarantined)} aside. The {audit.exposed_artifacts.length} results
        exposed to the fault were rebuilt from the kept files, and their first versions are withdrawn.{" "}
        {UNDER_REVIEW.length ? `Summaries that still use the first version and are under review: ${UNDER_REVIEW.join(" and ")}. ` : ""}MLB only: the international soccer verdict has
        not been re-established. Source: mlb-ingame-integrity.json and mlb-ingame-regeneration.json in public/data/audits.
      </figcaption>
    </figure>
  );
}
