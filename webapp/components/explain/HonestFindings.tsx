// HonestFindings.tsx -- the recorded honest findings from the deep-data gates.
//
// Surfaces the on-disk verdict snapshot (gateVerdicts.ts, transcribed from
// data/frontend/funnel/*.json): the depth plateau (deeper data mostly did not
// improve on the base model), the ONE confirmed soccer corners CALIBRATION
// survivor (not counted as passing the multiplicity correction; vs_close UNPROVEN), and the parity-green frame.
//
// HONESTY RAILS: exactly one SHIP and it is CALIBRATION not edge; every other
// layer is a recorded REJECT/BLOCKED (a success). NO $ field; no edge claimed.

import { GATE_VERDICTS, SURVIVOR, countByVerdict } from "./gateVerdicts";
import type { Verdict } from "./gateVerdicts";
import { SignalVerdictBadge } from "@/components/depth";
import type { SignalVerdict } from "@/components/depth";
import { Panel, PanelHead } from "@/components/ui/terminal";

// Map the on-disk verdict snapshot onto the shared depth SignalVerdict vocab so
// the page reuses the canonical badge (SHIP always reads "calibration-only,
// vs_close UNPROVEN"; BLOCKED is the Tier-3 acquisition gate).
function toSignalVerdict(v: Verdict): SignalVerdict {
  return v === "BLOCKED" ? "TIER3_BLOCKED" : v;
}

function PlateauHeadline() {
  const rejects = countByVerdict("REJECT");
  const blocked = countByVerdict("BLOCKED");
  return (
    <Panel>
      <PanelHead title="the depth plateau (the honest finding)" />
      <p className="p-4 text-sm leading-relaxed text-muted-foreground">
        Adding deeper data mostly did not improve on the base model. These gates score
        against the base model, not the devigged close. Across the nine layers listed below:{" "}
        <span className="font-semibold text-foreground font-data">{rejects} recorded REJECTs</span>{" "}
        and {blocked} not tested, no data (<span className="font-semibold text-foreground font-data">{blocked} TIER-3 BLOCKED</span>), against{" "}
        <span className="font-semibold text-tier-a font-data">1 CALIBRATION survivor</span>. In NBA,
        MLB and soccer, extra detail about the state of play did not improve the forecast once the
        margin and the time left were known.
      </p>
    </Panel>
  );
}

function SurvivorCard() {
  return (
    <Panel className="border-tier-a/60">
      <PanelHead
        title="soccer corners -- CALIBRATION, not a market edge"
        right={
          <SignalVerdictBadge
            verdict="SHIP"
            stat="diff_corners_asof -- replicated E0/E1 + SP1/I1"
          />
        }
      />
      <div className="p-4">
        <p className="text-sm leading-relaxed text-muted-foreground">
          One signal passed the two-corpus, base-skill and planted-null checks, but is not counted
          as passing the multiple-testing control: the as-of corners differential
          (<span className="font-data text-foreground/80">diff_corners_asof</span>) improved
          held-out home-win Brier in both separate league pairs (E0/E1, the top two English
          leagues, and SP1/I1, the top Spanish and Italian leagues), the base was skillful, and the planted-null rejected. No published artifact on this site
          carries its p-value, so none is printed. This is versus the base model, not the market;
          exploratory; not counted as surviving the multiplicity correction.
          It is kept as a proposal and is not added to any prediction.
        </p>
        <dl className="mt-2 grid gap-2 sm:grid-cols-3">
          {[
            { k: "deciding stat", v: "diff_corners_asof" },
            { k: "replicated on", v: "E0/E1 + SP1/I1" },
            { k: "planted-null", v: "rejected (good)" },
          ].map((s) => (
            <div key={s.k} className="border border-border bg-surface-2 px-2 py-1.5">
              <dt className="microlabel">{s.k}</dt>
              <dd className="m-0 mt-0.5 font-data text-xs text-foreground">{s.v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 border border-warning/40 bg-warning/5 px-2.5 py-1.5 text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold uppercase tracking-wider text-warning">vs_close: </span>
          {SURVIVOR.vsClose}
        </p>
      </div>
    </Panel>
  );
}

function VerdictTable() {
  return (
    <Panel>
      <PanelHead title="gate verdicts by sport" />
      <div role="region" aria-label="Gate verdicts table, scrolls sideways" tabIndex={0} className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        <table role="table" className="stack-phone w-full text-left text-xs">
          <thead>
            <tr className="whitespace-nowrap">
              <th scope="col" className="microlabel px-3 py-1.5">sport</th>
              <th scope="col" className="microlabel px-3 py-1.5">deep-data layer gated</th>
              <th scope="col" className="microlabel px-3 py-1.5">verdict</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {GATE_VERDICTS.map((g) => (
              <tr key={g.layer} role="row" className="border-t border-border align-top hover:bg-surface-2">
                <td role="cell" className="px-3 py-1.5 font-data uppercase text-muted-foreground">{g.sport}</td>
                <td role="cell" className="px-3 py-1.5">
                  <div className="text-foreground">{g.what}</div>
                  <div className="mt-0.5 text-muted-foreground">{g.reason}</div>
                </td>
                <td role="cell" className="px-3 py-1.5">
                  <SignalVerdictBadge
                    verdict={toSignalVerdict(g.verdict)}
                    stat={g.reason}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export function HonestFindings() {
  return (
    <section aria-label="honest findings" className="flex flex-col gap-3">
      <h2 className="microlabel">what the tests found</h2>
      <PlateauHeadline />
      <SurvivorCard />
      <VerdictTable />
      <p className="text-xs leading-relaxed text-muted-foreground">
        Source: the recorded deep-data gate artifacts. For system health, use the
        Desk health page and its as-of date.
      </p>
    </section>
  );
}
