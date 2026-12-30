// /analytics/the-loop -- "The Loop": the research loop. Discovery -> leak-free
// gate -> verdict -> verified or not confirmed, fed by committed artifacts. Build-time server
// component; readFileSync from public/data/showcase only, no live data, no dollar claim.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { LoopDiagram, type LoopStats } from "@/components/analytics/LoopDiagram";
import { Receipt, type ReceiptData } from "@/components/analytics/Receipt";
import { ScoutNote, type ScoutEnvelope } from "@/components/analytics/ScoutNote";
import { ScoutQuestions } from "@/components/analytics/ScoutQuestions";
import { VerdictDot, type Verdict } from "@/components/analytics/VerdictDot";
import { VerdictLegend } from "@/components/analytics/VerdictLegend";
import { ClaimHistory } from "@/components/analytics/claim-history/ClaimHistory";
import { pickQuestions } from "@/lib/analytics/askPicks";
import { claimFamilyId, claimFamilyLabel, flipDestinations } from "@/lib/analytics/claimHistory";
import { loadClaimHistory } from "@/lib/analytics/claimHistory.server";
import { loadHeldCounts, loadKinds, loadLoopCounts } from "@/lib/analytics/researchLoopCounts.server";
import { LoopCountCharts, RejectionCharts } from "./LoopCounts";
import { KindsOfIdea } from "./KindsOfIdea";
import { SampleSizes } from "./SampleSizes";
import { PageAnswer } from "@/components/charts/PageAnswer";
import { count } from "@/components/charts/answerMath";
import "./the-loop.css";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/analytics/the-loop/", {
  title: "How an idea is tested",
  description:
    "How CourtVision tests proposed signals on past data, and a searchable record of claim families with each recorded verdict, including nulls and retractions.",
});

// Clone-safe: process.cwd() is the webapp root at build; join keeps it repo-
// relative. Missing artifact (fresh clone) -> null -> the page degrades to a
// pending state rather than hard-failing the export build (IA Sec. 5).
const DIR = join(process.cwd(), "public", "data", "showcase");
const OUT = "scripts/platformkit/analytics_showcase/out"; // canonical producer path, for receipts
function readJson<T>(name: string): T | null {
  try {
    // Strip bare NaN (some ledgers carry a p-value NaN) before parse -- matches the
    // Home page guard. Without it JSON.parse throws, is swallowed, and the census
    // reads "not available" while Home shows the live ones.
    return JSON.parse(readFileSync(join(DIR, `${name}.json`), "utf-8").replace(/\bNaN\b/g, "null")) as T;
  } catch {
    return null;
  }
}

interface Ledger { overall_counts?: Record<string, number> }
interface Graveyard {
  full_history_row_count?: number;
  latest_per_signal_graveyard_count?: number;
  reject_row_count?: number;
}
interface Honesty { headline?: string; generated_at?: string; sports?: Array<{ sport: string; total: number; not_testable: number }> }

const SPORT: Record<string, string> = { basketball_nba: "NBA", mlb: "MLB", soccer: "Soccer", tennis: "Tennis" };
function verdictOf(s: string): Verdict {
  const u = s.toUpperCase();
  if (u.includes("CONFIRM") || u === "VERIFIED") return "confirmed";
  if (u.includes("NOT_TESTABLE")) return "not_testable";
  if (u.includes("PROVISIONAL")) return "pending";
  return "null";
}
function shortVerdict(s: string): string {
  return s.replace(/_/g, " ");
}
/** A count from its file, or plain words when the file or field is missing: never a typed figure. */
const countText = (n?: number) => n?.toLocaleString("en-US") ?? "not available";
const day = (iso?: string) => (iso ? iso.slice(0, 10) : undefined);

const wrap: CSSProperties = { maxWidth: "var(--page-max)", margin: "0 auto", padding: "0 var(--page-pad)" };
const h2: CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 500, fontSize: 30, letterSpacing: "-.01em", color: "var(--ink)" };
const lede: CSSProperties = { fontSize: 15.5, lineHeight: 1.6, color: "var(--ink-2)", maxWidth: 660 };

function StatCell({ num, unit, label, chip }: { num: string; unit?: string; label: string; chip: ReceiptData }) {
  return (
    <div style={{ background: "var(--paper-raised)", padding: "22px 20px" }}>
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 500, fontSize: "2.4rem", lineHeight: 1, fontFeatureSettings: "'tnum' 1", color: "var(--ink)" }}>
        {num}
        {unit ? <span style={{ fontSize: "0.85rem", color: "var(--ink-3)", marginLeft: 5 }}>{unit}</span> : null}
      </div>
      <div style={{ fontSize: 13, color: "var(--ink-2)", margin: "8px 0 10px" }}>{label}</div>
      <Receipt {...chip} />
    </div>
  );
}

export default function TheLoopPage() {
  const claimLedger = loadClaimHistory();
  const ml = readJson<Ledger>("mechanism_ledger_export");
  const gv = readJson<Graveyard>("reject_graveyard");
  const hx = readJson<Honesty>("honesty_exhibit");

  const by = claimLedger.byStatus;
  const families = claimLedger.families.length;
  const verified = by.verified ?? 0;
  const provisional = by.provisional ?? 0;
  const graveyard = (by.null ?? 0) + (by.not_testable ?? 0) + (by.retracted ?? 0);
  // ARTIFACT_CONFIRMED means a pattern was shown to be an artifact, yet the producers file it under verified.
  const artifactOnly = claimLedger.families.filter(
    family => family.currentStatus === "verified" && family.history[family.history.length - 1]?.verdict === "ARTIFACT_CONFIRMED",
  );
  const factory = hx?.sports?.find(row => row.sport === "interaction_factory");
  const flips = flipDestinations(claimLedger);
  const repeated = claimLedger.families.filter(family => family.history.length > 1).length;
  const stats: LoopStats = { families, verified, graveyard, provisional, flips: flips.length };
  const sbAsOf = day(claimLedger.asOf || undefined);

  const oc = ml?.overall_counts || {};
  const counts = loadLoopCounts(claimLedger);

  const fwdChip = (extra: Partial<ReceiptData>): ReceiptData => ({
    sourceArtifact: `${OUT}/fwd_claim_scoreboard.json`,
    asOf: sbAsOf,
    verdict: "descriptive_only",
    ...extra,
  });

  const scout: ScoutEnvelope = {
    status: "ok",
    prose:
      `The ledger retains confirmed, null, untestable and retracted claims. Of ${families} tracked families, ` +
      `**${verified}** are verified and **${graveyard}** are recorded as nulls, not-testables, or ` +
      `retractions, kept in the same ledger they are confirmed from. ` +
        `**${repeated}** families have multiple recorded runs. Of those, **${stats.flips}** changed verdict. Halves, seasons and replications of one idea are listed as separate families, so this is not a count of independent findings. The name of a claim is the idea tested; a confirmed effect can run the other way.`,
    chips: [
      fwdChip({ value: String(verified), label: "verified families", verdict: "confirmed" }),
      fwdChip({ value: String(graveyard), label: "kept in the ledger (null / not-testable / retracted)", verdict: "null" }),
      fwdChip({ value: String(stats.flips), label: "families that flipped their own verdict", verdict: "not_testable" }),
    ],
  };

  // Verbatim corpus questions (status ok) so each pill phrase-resolves to a real
  // Scout answer instead of dead-ending on "No verified answer."
  const questions = pickQuestions([
    "how system grade itself self-grading",
    "candidate signals rejected reject",
    "findings flip verdict re-test",
  ]);

  return (
    <div style={{ ...wrap, paddingTop: 56, paddingBottom: 24 }}>
      <header style={{ maxWidth: 720 }}>
        <div className="overline" style={{ marginBottom: 12 }}>The research loop</div>
        <h1 className="serif an-title" style={{ marginBottom: 16 }}>
          How proposed signals are tested.
        </h1>
      </header>
      {families ? <PageAnswer
        question="How many of the tested ideas held up?"
        answer={<>{count(verified)} of {count(families)} claim families held in our own latest test; {count(graveyard)} did not, could not be tested, or were withdrawn; {count(provisional)} are undecided.</>}
        sample={<>{count(claimLedger.families.reduce((sum, family) => sum + family.history.length, 0))} recorded runs of {count(families)} families, as listed on {sbAsOf ?? "an unpublished date"}. Halves and seasons of one idea are listed separately, so no interval on the share would be meaningful.</>}
        notShown={<>Any comparison with a market price. Most of the ideas that held did so in one local test and have not been repeated on other data.</>}
      /> : null}
      <div style={{ maxWidth: 720, margin: "20px 0 40px" }}>
        <p style={{ ...lede, maxWidth: 620 }}>
          CourtVision proposes signals, tests them under a leak-free gate (no information from after the forecast time), and keeps every null, not-testable, and
          retraction in the same ledger it confirms from. &ldquo;Confirmed&rdquo; means the effect held in our own
          test; it does not mean the signal shipped. {counts.catalog ? `Of ${count(counts.catalog.tested)} candidate signal classes, ${count(counts.catalog.shipped)} shipped.` : "The count of shipped signals is not available."}
        </p>
        <VerdictLegend style={{ marginTop: 22 }} />
      </div>
      <nav className="loop-contents" aria-label="On this page"><a href="#counts">Tested, rejected, shipped</a><a href="#kinds">Kinds of idea</a><a href="#samples">Sample sizes</a><a href="#the-loop">The steps</a><a href="#scoreboard">Latest results</a><a href="#flips">Changed verdicts</a><a href="#rejected">Rejected ideas</a><a href="#ledger">Every claim</a></nav>
      <LoopCountCharts counts={counts} artifactOnly={artifactOnly} />
      <KindsOfIdea {...loadKinds()} held={loadHeldCounts(claimLedger)} />
      <SampleSizes ledger={claimLedger} />

      <section id="the-loop" aria-label="The loop" style={{ marginBottom: 56 }}>
        <LoopDiagram stats={stats} />
      </section>

      <section id="scoreboard" aria-label="Scoreboard" style={{ marginBottom: 56 }}>
        <h2 style={{ ...h2, marginBottom: 18 }}>The count, by latest result</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 1, background: "var(--rule)", border: "1px solid var(--rule)", borderRadius: 12 }}>
          <StatCell num={families.toLocaleString("en-US")} label="claim families tracked" chip={fwdChip({ value: String(families), label: "self-grading scoreboard" })} />
          <StatCell num={String(verified)} label="verified (confirmed)" chip={fwdChip({ value: String(verified), label: "verified families", verdict: "confirmed" })} />
          <StatCell num={String(graveyard)} label="null, not-testable, or retracted" chip={fwdChip({ value: String(graveyard), label: "kept in the ledger", verdict: "null" })} />
          <StatCell num={String(provisional)} label="provisional" chip={fwdChip({ value: String(provisional), label: "provisional families" })} />
        </div>
        <p style={{ ...lede, marginTop: 12, display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 10px" }}>
          <span><strong style={{ color: "var(--ink)" }}>{stats.flips}</strong> families changed status across runs. They are already counted above.</span>
          <Receipt {...fwdChip({ value: String(stats.flips), label: "families with a status change", verdict: "not_testable" })} />
        </p>
        {artifactOnly.map(family => (
          <p key={claimFamilyId(family)} style={{ ...lede, marginTop: 18 }}>
            One of the verified families is not a finding: <strong style={{ color: "var(--ink)" }}>{family.hypothesis.replace(/_/g, " ")}</strong> ({SPORT[family.sport] || family.sport}).
            Its verdict, ARTIFACT CONFIRMED, records that the pattern came from how the paper orders were selected and did
            not replicate on a second corpus. The confirmed counts on this page include it too.
          </p>
        ))}
        <p style={{ ...lede, marginTop: 18, display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 10px" }}>
          <span>
            The scoreboard above counts each claim family once, by its latest verdict. The mechanism ledger counts every recorded run of those same families, so a family tested twice appears twice. Recorded runs: <strong style={{ color: "var(--ink)" }}>{countText(oc.total)}</strong>. Confirmed: <strong style={{ color: "var(--ink)" }}>{countText(oc.confirmed)}</strong>. Null: <strong style={{ color: "var(--ink)" }}>{countText(oc.null)}</strong>. Not testable: <strong style={{ color: "var(--ink)" }}>{countText(oc.not_testable)}</strong>.
          </span>
          <Receipt sourceArtifact={`${OUT}/mechanism_ledger_export.json`} label="mechanism ledger (4 sports)" verdict="descriptive_only" />
        </p>
        <p style={{ ...lede, marginTop: 6, display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 10px" }}>
          <span>
            <em>{hx?.headline || "we publish our nulls"}</em>
            {factory ? `. This is a different count. It adds a fifth ledger of two-way signal combinations (${factory.total.toLocaleString("en-US")} rows, ${factory.not_testable.toLocaleString("en-US")} of them not testable; its confirmed count includes provisional survivors), and it leaves out the failed replications and other results that the count above files under null.` : null}
          </span>
          <Receipt sourceArtifact={`${OUT}/honesty_exhibit.json`} label="honesty exhibit (all ledgers)" asOf={day(hx?.generated_at)} dateKind="snapshot" verdict="null" />
        </p>
      </section>

      <section id="flips" aria-label="Verdict flips" style={{ marginBottom: 56 }}>
        <h2 style={{ ...h2, marginBottom: 8 }}>{stats.flips} claim families changed verdict.</h2>
        <p style={{ ...lede, marginBottom: 20 }}>
          The scoreboard records multiple runs for {repeated} families. These {stats.flips} had more than one
          distinct status. Open a history to see each run in the order the scoreboard lists it.
          CONFIRMED LOCAL: the effect held in one test of our own. NULL LOCAL: the result did not
          clear the test's threshold; that does not show there is no effect.
          PROVISIONAL: not settled. NOT TESTABLE: that run gave no usable test result.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {flips.map((f) => {
            const last = f.history[f.history.length - 1];
            const chip: ReceiptData = {
              value: last?.effect != null ? String(last.effect) : undefined,
              label: f.verdictSequence[f.verdictSequence.length - 1],
              sourceArtifact: `${OUT}/fwd_claim_scoreboard.json`,
              asOf: sbAsOf,
              n: last?.n ?? undefined,
              corpus: last?.corpus ?? undefined,
              verdict: verdictOf(f.currentStatus),
            };
            return (
              <div key={`${f.sport}-${f.hypothesis}`} style={{ background: "var(--paper-raised)", border: "1px solid var(--rule)", borderRadius: "var(--radius-card)", boxShadow: "var(--shadow-card)", padding: "14px 16px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px" }}>
                <span style={{ fontWeight: 700, fontSize: 11, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--accent)", flex: "0 0 64px" }}>{SPORT[f.sport] || f.sport}</span>
                <span title={f.hypothesis} style={{ fontFamily: "var(--font-display)", fontSize: 17, color: "var(--ink)", flex: "1 1 200px", minWidth: 0 }}>{claimFamilyLabel(f)}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  {f.verdictSequence.map((v, i) => (
                    <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      {i > 0 ? <span aria-hidden style={{ color: "var(--ink-3)", fontSize: 12 }}>&rarr;</span> : null}
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--ink-2)", padding: "3px 8px", border: "1px solid var(--rule-strong)", borderRadius: "var(--radius-pill)" }}>
                        <VerdictDot verdict={verdictOf(v)} size={6} />
                        {shortVerdict(v)}
                      </span>
                    </span>
                  ))}
                </span>
                <span style={{ flex: "0 0 auto" }}>
                  <Receipt {...chip} />
                </span>
                <a href={`#${claimFamilyId(f)}`} style={{ fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>View full history</a>
              </div>
            );
          })}
        </div>
      </section>

      <section id="rejected" aria-label="The graveyard" style={{ marginBottom: 56 }}>
        <h2 style={{ ...h2, marginBottom: 8 }}>Rejected ideas stay on the record</h2>
        <p style={{ ...lede, marginBottom: 20 }}>
          Every reject and defer is recorded, categorized, and counted. A rejected signal is a result
          too: the idea did not help on the data it was tested on.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 1, background: "var(--rule)", border: "1px solid var(--rule)", borderRadius: 12 }}>
          <StatCell num={countText(gv?.reject_row_count)} label="reject or defer rows recorded" chip={{ sourceArtifact: `${OUT}/reject_graveyard.json`, label: "reject ledger", verdict: "null" }} />
          <StatCell num={countText(gv?.latest_per_signal_graveyard_count)} label="distinct signals on a reject verdict now" chip={{ sourceArtifact: `${OUT}/reject_graveyard.json`, label: "latest-verdict graveyard", verdict: "null" }} />
          <StatCell num={countText(gv?.full_history_row_count)} label="total verdict rows across all reruns" chip={{ sourceArtifact: `${OUT}/reject_graveyard.json`, label: "full verdict history", verdict: "descriptive_only" }} />
        </div>
        <RejectionCharts counts={counts} />
      </section>

      <div id="ledger"><ClaimHistory ledger={claimLedger} /></div>

      <ScoutNote envelope={scout} />
      <ScoutQuestions questions={questions} heading="Ask Scout about the loop" />
    </div>
  );
}
