// page.test.tsx -- /graveyard/: the ledger-by-type table keeps its two vocabularies apart.
// Gate ledger tokens (SHIP, SHIP_REVIEW, WORSE, ...) render as GateStatus with their gloss,
// packet verdicts (REJECT, NOT_TESTABLE, ...) as VerdictLabel, and the page carries one legend
// for exactly the gate tokens present. Per-file vitest test (never the full suite).
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import rejects from "@/public/data/showcase/reject_graveyard.json";
import { GATE_GLOSS, gateStatusesIn, isPacketVerdict } from "@/components/evidence";
import ledger from "@/public/data/showcase/mechanism_ledger_export.json";
import { IDEA_NAME } from "@/components/evidence/ideaNames";
import { REASONS, ideaKey, reasonOf, rejectedIdeas, workedExamples } from "@/components/evidence/ledgerIdeas.server";
import { RETRACTED_TOKENS } from "@/lib/packetVerdicts";
import { weekOf } from "./LogCharts";
import GraveyardPage from "./page";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
afterEach(cleanup);

const verdicts = Object.keys((rejects as { verdicts_by_type: Record<string, number> }).verdicts_by_type);

describe("/graveyard ledger by type", () => {
  it("renders gate tokens as GateStatus, packet verdicts as VerdictLabel, and one legend for the tokens present", () => {
    render(<GraveyardPage />);
    const table = screen.getByTestId("ledger-by-type");
    const gates = gateStatusesIn(verdicts);
    expect(gates).toEqual(expect.arrayContaining(["SHIP", "SHIP_REVIEW", "WORSE"])); // the staged ledger holds gate tokens
    for (const t of gates) {
      const el = table.querySelector(`[data-gate="${t}"]`);
      expect(el).toHaveClass("ev-gate");
      expect(el).toHaveTextContent(GATE_GLOSS[t]);
      expect(el?.getAttribute("title")).toContain("gate ledger status, not a packet verdict");
    }
    for (const row of table.querySelectorAll("tbody > tr")) { // no row is a bare code
      expect(row.querySelector("td")!.textContent).toMatch(/[a-z]{3,} [a-z]{2,}/);
    }
    for (const v of verdicts.filter(isPacketVerdict)) {
      expect(table.querySelector(`[data-verdict="${v}"]`)).toHaveClass("ev-verdict");
    }
    expect(table.querySelectorAll("[data-gate][data-verdict]").length).toBe(0);
    expect(table.querySelectorAll("tbody > tr").length).toBe(verdicts.length);

    const legend = screen.getByTestId("gate-status-legend");
    expect(legend.textContent).toMatch(/^Gate ledger statuses, not packet verdicts: /);
    for (const t of gates) expect(legend).toHaveTextContent(`${t} = ${GATE_GLOSS[t]}`);
    expect(legend).not.toHaveTextContent("REJECT");
    expect(screen.getAllByTestId("gate-status-legend").length).toBe(1);
  });
  it("leads in plain words, dates the heading, merges nba keys and glosses SHIP", () => {
    const { container } = render(<GraveyardPage />);
    expect(container.querySelector('[data-role="lead"]')!.textContent).toContain(
      "Every idea I tested is kept here, including the ones that failed. A 'confirmed' hypothesis held up in its own test; that is not the same as shipping, and none of the 60 candidate signal classes has shipped (verdicts only: per-signal statistics were not archived, so the family-wide test cannot be computed).");
    const r = rejects as { full_history_row_count: number; reject_row_count: number; latest_per_signal_graveyard_count: number };
    const what = container.querySelector('[data-role="what"]')!.textContent!;
    for (const v of [r.full_history_row_count, r.reject_row_count, r.latest_per_signal_graveyard_count]) expect(what).toContain(v.toLocaleString("en-US"));
    expect(container.querySelector('[data-role="asof"]')!.textContent).toMatch(/as of \d{4}-\d{2}-\d{2}/);
    const heads = [...container.querySelectorAll("th")];
    expect(heads.find((h) => h.getAttribute("title") === "confirmed")!.textContent).toBe("Held up in its own test");
    expect(heads.some((h) => /^(null|total|survival)$/.test(h.textContent ?? ""))).toBe(false);
    const nbaRows = [...container.querySelectorAll("tbody tr")].filter((r) => r.querySelector("td")?.textContent === "NBA");
    expect(nbaRows.length).toBe(2); // one in the nulls table, one (merged) in the survival table
    const gloss = container.querySelector('[data-role="ship-gloss"]')!;
    expect(gloss.textContent).toContain(String((rejects as { verdicts_by_type: Record<string, number> }).verdicts_by_type.SHIP));
    expect(gloss.textContent).toContain("none of the 60 candidate classes shipped");
  });
});

type LedgerRow = { mechanism: string; verdict: string; bucket: string; effect: number | null; p: number | null; evidence: string };
const bySport = (ledger as unknown as { by_sport: Record<string, { mechanisms: LedgerRow[] }> }).by_sport;

describe("/graveyard ideas by name", () => {
  it("lists every idea that did not hold in all the tests that ran, in plain words", () => {
    const { container } = render(<GraveyardPage />);
    for (const s of rejectedIdeas()) {
      const rows = bySport[s.key].mechanisms;
      const ran = new Set(rows.filter((r) => r.bucket !== "not_testable").map((r) => ideaKey(r.mechanism)));
      const failed = new Set(rows.filter((r) => (r.bucket === "not_testable" ? !ran.has(ideaKey(r.mechanism)) : r.bucket !== "confirmed" || r.verdict === "ARTIFACT_CONFIRMED")).map((r) => ideaKey(r.mechanism)));
      expect(new Set(s.ideas.map((i) => i.key)), s.key).toEqual(failed);
      expect(s.total).toBe(new Set(rows.map((r) => ideaKey(r.mechanism))).size);
      for (const i of s.ideas) expect(IDEA_NAME[i.key], i.key).toBeTruthy();
      expect(container.querySelectorAll(`[data-testid="ideas-${s.key}"] tbody tr`)).toHaveLength(s.ideas.length);
    }
    expect(new Set(rejectedIdeas().flatMap((s) => s.ideas.map((i) => i.key))).size).toBe(Object.keys(IDEA_NAME).length);
    expect(container.querySelectorAll('[data-testid="reasons-by-sport"] figure')).toHaveLength(4);
    for (const a of container.querySelectorAll('nav[aria-label="On this page"] a')) expect(container.querySelector(a.getAttribute("href")!)).not.toBeNull();
    expect(container.textContent).not.toMatch(/\b(perfect|validated|proven|state of the art|production ready)\b|NaN|undefined/i);
    for (const t of RETRACTED_TOKENS) expect(container.textContent).not.toContain(t);
  });
  it("joins the re-runs that the ledger files under another name", () => {
    const nba = rejectedIdeas().find((s) => s.key === "basketball_nba")!;
    expect(nba.ideas.find((i) => i.key.includes("tov_pts"))).toMatchObject({ reason: "unsettled", runs: 2 });
    expect(nba.ideas.filter((i) => /fast_break_pts|paint_pts/.test(i.key))).toEqual([]); // both held up on a second season
    for (const s of rejectedIdeas()) { // a re-run left under a name of its own would be counted twice
      const names = bySport[s.key].mechanisms.map((r) => r.mechanism.replace(/__.*$/, ""));
      for (const m of names.filter((x) => /_(replication|q8|at_scale)(_|$)/.test(x))) expect(names, m).toContain(ideaKey(m));
      for (const m of names) expect(ideaKey(m)).not.toMatch(/_(replication|q8|at_scale)(_|$)/);
    }
  });
  it("sorts an idea by its rows", () => {
    const row = (verdict: string, bucket: string, p: number | null) => ({ mechanism: "x", verdict, bucket, effect: 0, p, evidence: "" });
    const [pass, clear, flat, none] = [row("CONFIRMED_LOCAL", "confirmed", 0.001), row("NULL_LOCAL", "null", 0.001), row("NULL_LOCAL", "null", 0.4), row("NOT_TESTABLE", "not_testable", null)];
    expect([[pass], [none, pass], [clear], [clear, flat], [pass, flat], [none]].map(reasonOf)).toEqual([null, null, "small", "none", "unsettled", "untestable"]);
  });
  it("works three rejections through with the ledger's own numbers", () => {
    render(<GraveyardPage />);
    const text = screen.getByTestId("worked-examples").textContent!;
    const examples = workedExamples();
    const list = rejectedIdeas().flatMap((s) => s.ideas.map((i) => ({ ...i, sport: s.key })));
    for (const e of examples) expect(list.find((i) => i.key === e.key && i.sport === e.sport)!.reason, e.key).toBe(e.reason);
    expect(new Set(examples.map((e) => REASONS[e.reason].label)).size).toBe(3);
    const ace = bySport.tennis.mechanisms.find((r) => r.mechanism === "ball_cycle_ace_rate")!;
    expect(ace.evidence).toContain("0.0668");
    expect(text).toContain("6.68%");
    // The sentences that state a direction hold in the rows they describe.
    for (const h of ["h1", "h2"]) expect(bySport.basketball_nba.mechanisms.find((r) => r.mechanism === `rest_differential_margin__${h}`)!.effect!).toBeLessThan(0);
    expect(text).toContain("worse in only 1 of 3 seasons");
    expect(text).toContain("Only season 2025 passed on its own");
  });
  it("counts a week from its Monday", () => {
    expect([weekOf("2026-06-09"), weekOf("2026-06-14"), weekOf("2026-06-15")]).toEqual(["2026-06-08", "2026-06-08", "2026-06-15"]);
  });
});
