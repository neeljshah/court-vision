// desk-pages.test.tsx -- Lane D (2026-10-20): the /desk Record hub and /desk/health
// render from the staged export + committed receipts, carry an as-of on every panel,
// never read the viewer clock, and use no banned word.
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, cleanup, within } from "@testing-library/react";
import DeskRecordPage from "../page";
import DeskHealthPage from "../health/page";
import DeskExecutionPage from "../execution/page";
import DeskIngamePage from "../ingame/page";
import DeskModelsPage from "../model-cards/page";
import { loadPaperLedger } from "@/components/desk/paperLedger.server";
import { loadDesk } from "@/lib/desk.server";
import { inWords, stepText } from "@/components/desk/deskWords";
import { receiptHref } from "@/components/desk/deskExtras.server";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
afterEach(cleanup);

const BANNED = /\b(edge|roi|profit|beats|money)\b/i;
const VIEWER_CLOCK = /just now|\d+s ago|\d{1,2}:\d{2}:\d{2}\s?(AM|PM)/;
const src = (rel: string) => readFileSync(join(process.cwd(), rel), "utf-8");

function commonRails() {
  const text = document.body.textContent ?? "";
  expect(text).not.toMatch(BANNED);
  expect(text).not.toMatch(VIEWER_CLOCK);
  const stamps = screen.getAllByTestId("section-asof");
  expect(stamps.length).toBeGreaterThan(3);
  for (const s of stamps) expect(s.textContent).toMatch(/^as of (\d{4}-\d{2}-\d{2}|: not stated in the receipt)$/);
  expect(screen.getByTestId("desk-dates").textContent).toMatch(/2026-09-24[\s\S]*2026-10-03[\s\S]*2026-10-06/);
}

describe("/desk Record hub", () => {
  it("renders the census COVERAGE_LOW cause as a gate ledger status with its legend, never as a verdict", () => {
    render(<DeskRecordPage />);
    const census = screen.getByTestId("census-summary");
    const el = census.querySelector('[data-gate="COVERAGE_LOW"]');
    expect(el).toHaveClass("ev-gate");
    expect(el?.getAttribute("title")).toBe("COVERAGE_LOW: too little coverage. gate ledger status, not a packet verdict.");
    expect(census.querySelector('[data-verdict="COVERAGE_LOW"]')).toBeNull();
    expect(within(census).getByTestId("gate-status-legend").textContent)
      .toBe("Gate ledger statuses, not packet verdicts: COVERAGE_LOW = too little coverage.");
    expect(census.textContent).toMatch(/COVERAGE_LOW: 23 games/);
  });

  it("renders the status card, compact scoreboard, census, receipts and NotClaimed", () => {
    render(<DeskRecordPage />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Paper desk record");
    const status = screen.getByTestId("desk-status-card").textContent ?? "";
    expect(status).toMatch(/Last scored night\s*\d{4}-\d{2}-\d{2} (COMPLETE|PARTIAL)/);
    expect(status).toMatch(/\d+ of \d+ days/);
    expect(status).toMatch(/pct of days, window 2026-09-24 to 2026-10-18; not recomputed after 2026-10-18/);
    expect(status).toMatch(/min before the export was generated/);
    // one row per (sport, arm), INSUFFICIENT kept, per-cell detail behind <details>
    const table = screen.getByTestId("scoreboard-compact");
    const body = table.querySelectorAll(":scope > tbody > tr");
    expect(body.length).toBeLessThan(40);
    expect(table.textContent).toMatch(/INSUFFICIENT/);
    // no table inside a table cell; every cell of the export is a row or is named in a line
    expect(document.querySelector("td table")).toBeNull();
    const shown = screen.getAllByTestId("scoreboard-cells").reduce((a, c) => a + c.querySelectorAll("tbody > tr").length
      + [...c.querySelectorAll("li")].reduce((b, li) => b + Number(li.getAttribute("data-cells")), 0), 0);
    expect(shown).toBe(loadDesk()!.scoreboard!.rows.length);
    // first screen: one summary row per sport, floor 30 from figures; empty arms and mid rows explained
    const summary = screen.getByTestId("scoreboard-sport-summary").querySelectorAll("li");
    expect(summary.length).toBeGreaterThan(0);
    for (const li of summary) expect(li.textContent).toMatch(/^\w+: (\d+ of 30 games needed for a verdict; no verdict yet|\d+ games; verdict \S+)$/);
    expect(table.closest("details")?.querySelector("summary")?.textContent).toMatch(/^show the full cell grid \(\d+ cells\)$/);
    const empty = screen.getByTestId("scoreboard-empty-arms");
    expect(empty.querySelector("summary")?.textContent).toMatch(/^show \d+ empty arms$/);
    for (const tr of empty.querySelector("table")!.querySelectorAll("tbody > tr")) expect(tr.children[2].textContent).toBe("0");
    expect(screen.getByTestId("scoreboard-mid-note").textContent).toMatch(/target=mid[\s\S]*Brier 0\.0000[\s\S]*own mid price/);
    const census = screen.getByTestId("census-summary").textContent ?? "";
    expect(census).toMatch(/never judged: 79 games/);
    expect(census).toMatch(/no capture: 11 games/);
    expect(census).toMatch(/COVERAGE_LOW: 23 games/);
    expect(census).toMatch(/79 \+ 11 \+ 23 = 113/);
    const links = within(screen.getByTestId("night-receipt-links")).getAllByRole("link");
    expect(links[0].getAttribute("href")).toMatch(
      /^https:\/\/github\.com\/neeljshah\/court-vision\/blob\/master\/docs\/evidence\/forward\/nights\/\d{4}-\d{2}-\d{2}\.json$/);
    // every night is listed; only a receipt that exists in this repository is a link
    const desk = loadDesk()!;
    const items = within(screen.getByTestId("night-receipt-links")).getAllByRole("listitem");
    expect(items).toHaveLength(desk.health!.nights.length);
    for (const li of items) {
      const name = /nights\/\d{4}-\d{2}-\d{2}\.json/.exec(li.textContent ?? "")![0];
      const published = receiptHref(`docs/evidence/forward/${name}`) !== null;
      expect(within(li).queryAllByRole("link")).toHaveLength(published ? 1 : 0);
      expect(/receipt not published/.test(li.textContent ?? "")).toBe(!published);
    }
    // the ledger panel carries its own newest night, not the export date
    const ledgerEnd = desk.record!.ledger.map((r) => r.date).sort().pop()!;
    expect(document.body.textContent).toContain(`as of ${ledgerEnd}`);
    expect(document.body.textContent).toContain(`The newest ledger night in this export is ${ledgerEnd};`);
    expect(screen.getByTestId("desk-refreshed").textContent).toBe(
      `This public copy was last refreshed on ${desk.generated_at_utc.slice(0, 10)}; nights after ${desk.date} are not in it.`);
    expect(screen.getByTestId("desk-not-claimed")).toBeTruthy();
    commonRails();
  });
});

describe("/desk/health", () => {
  it("renders heartbeats, uptime table, check_all count and open issues with reasons", () => {
    render(<DeskHealthPage />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Desk health");
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/heartbeat:books_root/);
    expect(screen.getByTestId("health-paper-gloss").textContent).toMatch(/^PAPER ONLY: /);
    expect(text).toMatch(/Live shadow recorder:/);
    expect(text).toMatch(/Window 2026-09-24 to 2026-10-18 \(25 days\)/);
    // Schedules published after the receipt: 10-14 lists 6 games; 10-11 has no schedule file.
    expect(text).toMatch(/2026-10-14yes \(published later\)6 \(published later\)PARTIAL/);
    expect(text).toMatch(/2026-10-11no0none/);
    // no code without its words: every reason and step of the export has an entry in the one map
    for (const n of loadDesk()!.health!.nights) {
      for (const code of [...(n.reasons ?? []), ...n.steps.map((s) => s.name)]) expect(inWords(code), code).not.toBe(code);
    }
    expect(inWords("a_code_nobody_knows")).toBe("a_code_nobody_knows");
    expect(stepText({ name: "x", step_status: "KILLED", exit_code: 15, wall_s: 600, peak_mb: 212, reason: "step_deadline_exceeded" }))
      .toBe("stopped at its time limit, exit code 15, 10 min, up to 212 MB");
    expect(stepText({ name: "x", step_status: "RAN", exit_code: 0, wall_s: 24, peak_mb: null, reason: null })).toBe("ran, 24 s");
    expect(screen.getByTestId("check-all-count").textContent).toMatch(/\d+ of \d+ module self-checks PASS/);
    expect(screen.getByTestId("open-issues").textContent).toMatch(/\d+ open of \d+ issues/);
    commonRails();
  });
});

describe("plain words on every desk page", () => {
  it.each([["record", DeskRecordPage], ["health", DeskHealthPage], ["execution", DeskExecutionPage],
    ["ingame", DeskIngamePage], ["models", DeskModelsPage]] as const)("%s says what it is right under its h1", (_n, Page) => {
    render(<Page />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.nextElementSibling).toBe(screen.getByTestId("desk-plain"));
    expect(document.body.textContent).toMatch(/PAPER ONLY/);
  });

  it("the summary counts every night of the published ledger and gives no verdict", () => {
    const ledger = loadPaperLedger()!;
    render(<DeskRecordPage />);
    const text = screen.getByTestId("paper-summary").textContent ?? "";
    expect(text).toContain(`${ledger.length}, from ${ledger[0].date} to ${ledger[ledger.length - 1].date}`);
    expect(text).toContain(`Simulated fills${ledger.reduce((a, n) => a + n.fills, 0)} `);
    expect(text).toMatch(/not enough to judge \(INSUFFICIENT\): a verdict needs 30 games/);
  });

  it("a missing recorder receipt names the night and links the newest published one", () => {
    render(<DeskIngamePage />);
    const note = screen.getByTestId("recorder-missing");
    expect(note.textContent).toContain(`left no receipt for ${loadDesk()!.date}`);
    expect(within(note).getByRole("link").getAttribute("href")).toMatch(/live_shadow\/\d{4}-\d{2}-\d{2}\.json$/);
  });

  it("model cards put words beside each verdict code and say when a sport has no score", () => {
    render(<DeskModelsPage />);
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/TRAILS_CLOSE \(the model scored worse than the closing price\)/);
    expect(text).toMatch(/MATCHES_CLOSE \(cannot tell: the interval includes zero\)/);
    expect(screen.getAllByTestId("no-figure").length).toBeGreaterThan(0);
  });
});

describe("charts on the desk pages", () => {
  it("the models page draws every Brier figure that has an interval, with its sample size", () => {
    render(<DeskModelsPage />);
    const figs = loadDesk()!.models!.cards.flatMap((c) => c.figures).filter((f) => f.metric === "Brier" && f.ci95);
    const items = within(screen.getByTestId("intervals-Brier")).getAllByRole("listitem");
    expect(items).toHaveLength(figs.length);
    for (const f of figs) expect(items.some((i) => i.textContent!.includes(`n=${f.n!.toLocaleString("en-US")}`)), f.key).toBe(true);
  });

  it("the models chart counts its own rows and marks the provisional one", () => {
    render(<DeskModelsPage />);
    const chart = screen.getByTestId("intervals-Brier");
    const items = within(chart).getAllByRole("listitem");
    expect(screen.getByRole("heading", { name: `The ${items.length} comparisons on these cards` })).toBeTruthy();
    expect(items.filter((i) => /O\/U 2\.5.*provisional/.test(i.textContent ?? ""))).toHaveLength(1);
    expect(chart.querySelector("figcaption")!.textContent).toMatch(/join-integrity check[\s\S]*not published yet/);
  });

  it.each([["record", DeskRecordPage], ["execution", DeskExecutionPage], ["health", DeskHealthPage],
    ["models", DeskModelsPage]] as const)("the %s page links each part it lists", (_n, Page) => {
    const { container } = render(<Page />);
    const links = within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("link");
    for (const a of links) expect(container.querySelector(a.getAttribute("href")!), a.textContent ?? "").not.toBeNull();
  });
});

describe("source rails", () => {
  it("desk sources never read the viewer clock", () => {
    for (const f of ["app/(terminal)/desk/page.tsx", "app/(terminal)/desk/health/page.tsx",
      "components/desk/DeskStatus.tsx", "components/desk/deskExtras.server.ts", "components/desk/ScoreboardCompact.tsx"]) {
      expect(src(f)).not.toMatch(/Date\.now\(|new Date\(\)|toLocaleTimeString/);
    }
  });
});
