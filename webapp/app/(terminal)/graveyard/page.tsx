// app/graveyard/page.tsx -- killed signals at full prominence: nulls, REJECTs,
// and non-surviving mechanisms rendered as visibly as anything shipped.
// Static build-time read via showcase.server; no client fetch.
// The ledger-by-type table mixes two vocabularies: packet verdicts (VerdictLabel) and
// eval-gate ledger statuses (GateStatus, with its legend); neither is dressed as the other.

import { loadArtifact, receiptChip } from "@/lib/showcase.server";
import { Panel, PanelHead, Num } from "@/components/ui/terminal";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { GateStatus, GateStatusLegend, VERDICT_MEANING, VerdictLabel, gateStatusesIn, isGateStatus, isPacketVerdict } from "@/components/evidence";
import { Contents } from "@/components/evidence/Contents";
import { rejectedIdeas, workedExamples } from "@/components/evidence/ledgerIdeas.server";
import { LogCharts, type LogCounts } from "./LogCharts";
import { IdeaList, ReasonsBySport, WorkedExamples } from "./RejectedIdeas";

export const metadata: Metadata = pageMeta("/graveyard/", {
  title: "Rejected ideas",
  description:
    "Ideas I tested, counted by result, with the ones that failed. " +
    "None of the 60 candidate signal classes has shipped.",
});

type HonestySport = {
  sport: string;
  source: string;
  total: number;
  confirmed: number;
  null: number;
  not_testable: number;
  failed_replication: number;
  other: number;
};
type HonestyExhibit = {
  generated_at?: string | null;
  headline?: string;
  sports?: HonestySport[];
};
type RejectGraveyard = LogCounts & {
  source?: string;
  note?: string;
  latest_per_signal_graveyard_count?: number;
  history_vs_latest_disclosure?: string;
  verdicts_by_type?: Record<string, number>;
};
type MechanismSurvival = {
  source?: string;
  note?: string;
  overall?: { n: number; n_testable: number; n_confirmed: number; survival_rate: number };
  by_sport?: Record<string, { n: number; n_testable: number; n_confirmed: number; survival_rate: number }>;
};

// Plain-word labels; the raw artifact key stays in each header's title attribute.
const SPORT_NAME: Record<string, string> = { nba: "NBA", basketball_nba: "NBA", mlb: "MLB", soccer: "Soccer", tennis: "Tennis", interaction_factory: "Interaction factory (automated pairings)" };
const sportName = (k: string) => SPORT_NAME[k] ?? k;
const PACKET_URL = "https://github.com/neeljshah/court-vision/blob/master/docs/JOB_EVIDENCE_PACKET.md";
const GRAVEYARD_LEAD =
  "Every idea I tested is kept here, including the ones that failed. A 'confirmed' hypothesis held up in its own test; that is not the same as shipping, and none of the 60 candidate signal classes has shipped (verdicts only: per-signal statistics were not archived, so the family-wide test cannot be computed).";

type Survival = { n: number; n_testable: number; n_confirmed: number; survival_rate: number };
/** nba and basketball_nba are the same sport under two ledger keys: one row, counts summed. */
function mergeSports(bySport: Record<string, Survival>): [string, Survival][] {
  const out = new Map<string, Survival>();
  for (const [k, v] of Object.entries(bySport)) {
    const name = sportName(k);
    const prev = out.get(name);
    if (!prev) { out.set(name, { ...v }); continue; }
    const m = { n: prev.n + v.n, n_testable: prev.n_testable + v.n_testable, n_confirmed: prev.n_confirmed + v.n_confirmed, survival_rate: 0 };
    m.survival_rate = m.n_testable ? m.n_confirmed / m.n_testable : 0;
    out.set(name, m);
  }
  return [...out.entries()];
}

function Th({ label, raw, right = true }: { label: string; raw: string; right?: boolean }) {
  return <th scope="col" className={`microlabel px-3 py-1.5${right ? " text-right" : ""}`} title={raw}>{label}</th>;
}

/** Plain meaning of the log's own words (INSUFFICIENT: the packet's game count rule is about another table). */
const OTHER_WORD: Record<string, string> = {
  "NOT-REPLICATED": "Held on one data set but not on a second one.",
  DEFER: "Could not be built with the data I had, so there is no decision.",
  TIER3_BLOCKED: "Could not be run: the data it needs was missing.",
  INSUFFICIENT: "Too little data to decide.",
};
const count = (v?: number | null) => (v == null ? "an unknown number of" : v.toLocaleString("en-US"));

export default function GraveyardPage() {
  const honesty = loadArtifact("honesty_exhibit") as HonestyExhibit | null;
  const rejects = loadArtifact("reject_graveyard") as RejectGraveyard | null;
  const survival = loadArtifact("mechanism_survival") as MechanismSurvival | null;

  const honestyChip = receiptChip(honesty as never);
  const rejectChip = receiptChip(rejects as never);
  const survivalChip = receiptChip(survival as never);

  const verdictRows = Object.entries(rejects?.verdicts_by_type ?? {}).sort((a, b) => b[1] - a[1]);
  const sports = rejectedIdeas();
  const asOf = [honestyChip.asOf, rejectChip.asOf, survivalChip.asOf].find(Boolean)?.slice(0, 10) ?? null;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header>
        <p className="microlabel">evidence / rejected ideas</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          Rejected ideas (the graveyard)
        </h1>
        <p className="mt-1 font-data text-[11px] text-faint" data-role="asof">as of {asOf ?? "not dated in the staged artifacts"}</p>
        <p className="mt-2 text-base leading-relaxed text-foreground" data-role="what">
          An idea here is a belief about a sport, or something that might improve a forecast, such as rest days
          or recent form. My test log of forecast signals has one row for each test result, so an idea tested
          again gets a new row:{" "}
          {count(rejects?.full_history_row_count)} rows, of which {count(rejects?.reject_row_count)} rejected the idea or put it aside.{" "}
          {count(rejects?.latest_per_signal_graveyard_count)} ideas stand rejected on their latest test.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-foreground" data-role="lead">
          {GRAVEYARD_LEAD}{" "}
          <a href={PACKET_URL} className="underline">Source: evidence packet, section 4 (corrected 2026-09-03)</a>.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Why keep a rejected idea? So that I do not test it again as if it were new, and so that you can
          see how many tries stand behind anything that passed.
        </p>
      </header>

      <Contents items={[
        { id: "reasons", label: "Reasons by sport" }, { id: "examples", label: "Three worked examples" },
        ...sports.map((s) => ({ id: `ideas-${s.key}`, label: `${s.name} ideas` })),
        { id: "counts", label: "Counts by sport" }, { id: "log", label: "The test log" },
      ]} />

      <div id="reasons" className="scroll-mt-20"><ReasonsBySport sports={sports} /></div>
      <div id="examples" className="scroll-mt-20"><WorkedExamples examples={workedExamples()} /></div>
      <IdeaList sports={sports} />

      <div id="counts" className="scroll-mt-20">
        <h2 className="text-lg font-semibold text-foreground">The full counts</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          I keep two records. The first, above and in the next table, holds beliefs about the sports; its rows are public, except for
          the automated pairings. The second is the test log of forecast signals, further down; its counts are public and its rows are private. In these
          tables every test row counts, so an idea tested twice appears twice.
        </p>
      </div>

      <Panel>
        <PanelHead title="ideas tested, by sport and result" asOf={honesty?.generated_at ?? null} right={<ReceiptChip {...honestyChip} />} />
        <div role="region" aria-label="Nulls by sport" tabIndex={0} className="relative overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <table className="rows-stack w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <Th label="Sport" raw="sport" right={false} />
                <Th label="Ideas tested" raw="total" />
                <Th label="Held up in its own test" raw="confirmed" />
                <Th label="No effect found" raw="null" />
                <Th label="Could not be tested" raw="not_testable" />
                <Th label="Did not hold up when re-run" raw="failed_replication" />
                <Th label="Other (provisional or partial)" raw="other" />
              </tr>
            </thead>
            <tbody>
              {(honesty?.sports ?? []).map((s) => (
                <tr key={s.sport} className="border-b border-border hover:bg-surface-2">
                  <td className="px-3 py-1.5 font-data" title={s.sport}>{sportName(s.sport)}</td>
                  <td data-label="Ideas tested" className="px-3 py-1.5 text-right"><Num>{s.total}</Num></td>
                  <td data-label="Held up in its own test" className="px-3 py-1.5 text-right text-up"><Num>{s.confirmed}</Num></td>
                  <td data-label="No effect found" className="px-3 py-1.5 text-right text-down"><Num>{s.null}</Num></td>
                  <td data-label="Could not be tested" className="px-3 py-1.5 text-right text-faint"><Num>{s.not_testable}</Num></td>
                  <td data-label="Did not hold up when re-run" className="px-3 py-1.5 text-right text-danger"><Num>{s.failed_replication}</Num></td>
                  <td data-label="Other (provisional or partial)" className="px-3 py-1.5 text-right text-faint"><Num>{s.other}</Num></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div id="log" className="grid scroll-mt-20 grid-cols-1 gap-4 sm:grid-cols-2">
        <Panel>
          <PanelHead title="the test log" right={<ReceiptChip {...rejectChip} />} />
          <div className="p-3 text-sm">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold text-foreground"><Num>{rejects?.reject_row_count ?? "--"}</Num></span>
              <span className="text-muted-foreground">rows that rejected an idea or put it aside</span>
            </div>
            <div className="mt-1 font-data text-[11px] text-faint">
              <Num>{rejects?.full_history_row_count ?? "--"}</Num> rows in all, repeats included; <Num>{rejects?.latest_per_signal_graveyard_count ?? "--"}</Num> ideas (counted per sport) stand rejected on their latest test
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-faint">
              The two counts differ because the same idea was tested many times, and because the latest result of some ideas is no longer a rejection.
            </p>
          </div>
        </Panel>
        <Panel>
          <PanelHead title="ideas that held up in their own test" right={<ReceiptChip {...survivalChip} />} />
          <div className="p-3 text-sm">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold text-foreground">
                {survival?.overall ? `${(survival.overall.survival_rate * 100).toFixed(1)}%` : "--"}
              </span>
              <span className="text-muted-foreground">of the ideas that could be tested</span>
            </div>
            <div className="mt-1 font-data text-[11px] text-faint">
              <Num>{survival?.overall?.n_confirmed ?? "--"}</Num> held up of <Num>{survival?.overall?.n_testable ?? "--"}</Num> that could be tested; <Num>{survival?.overall?.n ?? "--"}</Num> written down in all
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-faint">
              The research loop page counts one more, because it still files one ARTIFACT_CONFIRMED row as confirmed; that verdict means the pattern was shown to be an artifact.
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-faint">Repeat runs of one idea each count. Holding up in one test is not the same as being used in a forecast.</p>
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHead title="every result in the test log, by type" />
        <div role="region" aria-label="Verdicts and gate statuses by type" tabIndex={0} className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <table className="w-full border-collapse text-sm" data-testid="ledger-by-type">
            <caption className="sr-only">Verdicts and gate statuses by type, full history</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="microlabel px-3 py-1.5 text-left">Verdict or status</th>
                <th scope="col" className="microlabel px-3 py-1.5 text-right">Rows</th>
              </tr>
            </thead>
            <tbody>
              {verdictRows.map(([verdict, count]) => (
                <tr key={verdict} className="border-b border-border">
                  <td className="px-3 py-1.5 font-mono text-[11px] font-bold text-foreground">
                    {isGateStatus(verdict) ? <><GateStatus token={verdict} />{verdict === "SHIP" && (
                      <span data-role="ship-gloss" className="ml-2 font-sans font-normal text-muted-foreground">
                        ({count} = SHIP rows the per-signal ledger gate logged across all reruns; none of the 60 candidate classes shipped)
                      </span>)}</>
                      : <>
                          {isPacketVerdict(verdict) ? <VerdictLabel verdict={verdict} qualifier={false} /> : verdict}
                          <span className="ml-2 font-sans font-normal text-muted-foreground">{OTHER_WORD[verdict] ?? (isPacketVerdict(verdict) ? VERDICT_MEANING[verdict] : "")}</span>
                        </>}
                  </td>
                  <td className="px-3 py-1.5 text-right"><Num>{count}</Num></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-3 py-2">
          <GateStatusLegend tokens={gateStatusesIn(verdictRows.map(([verdict]) => verdict))} />
        </div>
      </Panel>

      {rejects && <LogCharts log={rejects} />}

      {survival?.by_sport && (
        <Panel>
          <PanelHead title="share that held up, by sport" />
          <div role="region" aria-label="Survival rate by sport" tabIndex={0} className="relative overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <table className="rows-stack w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <Th label="Sport" raw="sport" right={false} />
                  <Th label="Ideas" raw="n" />
                  <Th label="Could be tested" raw="n_testable" />
                  <Th label="Held up in its own test" raw="n_confirmed" />
                  <Th label="Share that held up" raw="survival_rate" />
                </tr>
              </thead>
              <tbody>
                {mergeSports(survival.by_sport).map(([sport, s]) => (
                  <tr key={sport} className="border-b border-border hover:bg-surface-2">
                    <td className="px-3 py-1.5 font-data">{sport}</td>
                    <td data-label="Ideas" className="px-3 py-1.5 text-right"><Num>{s.n}</Num></td>
                    <td data-label="Could be tested" className="px-3 py-1.5 text-right"><Num>{s.n_testable}</Num></td>
                    <td data-label="Held up in its own test" className="px-3 py-1.5 text-right text-up"><Num>{s.n_confirmed}</Num></td>
                    <td data-label="Share that held up" className="px-3 py-1.5 text-right"><Num>{(s.survival_rate * 100).toFixed(1)}%</Num></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
