import { render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PACKET_VERDICTS, BANNED_COPY, RETRACTED_TOKENS, type PacketVerdict } from "@/lib/packetVerdicts";
import { decompose } from "@/components/analytics/calibration/CalibrationDecomposition";
import { plainVerdict, SPORT } from "@/components/analytics/calibration/CalibrationVerdictTable";
import CalibrationPage from "./page";

type Fig = { key: string; sport: string; market: string; metric: string; n?: number; n_unit?: string; model?: number; close?: number; verdict: string; ci95?: [number, number] };
const canon = JSON.parse(readFileSync(join(process.cwd(), "../docs/evidence/CANONICAL_FIGURES.json"), "utf-8")) as { figures: Fig[] };
const VERDICT_WORD = new RegExp(`\\b(${PACKET_VERDICTS.join("|")})\\b`);

/** Text of a subtree without the glossary tooltips Term mounts (their definitions are kit text, not page prose). */
function prose(el: Element, drop = ""): string {
  const copy = el.cloneNode(true) as HTMLElement;
  copy.querySelectorAll([".ev-term__tip", drop].filter(Boolean).join(", ")).forEach((n) => n.remove());
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

// Sport, market and the verdict in plain words, re-derived from the JSON; repeats print once.
function clauses(rows: Fig[]): string {
  const out: string[] = [];
  for (const f of rows) {
    const zero = f.ci95 != null && f.ci95[0] <= 0 && f.ci95[1] >= 0;
    const c = `${SPORT[f.sport] ?? f.sport} ${f.market}: ${zero ? "cannot tell (the interval includes zero)" : plainVerdict(f.verdict as PacketVerdict)}`;
    if (!out.includes(c)) out.push(c);
  }
  return out.join("; ");
}

describe("/analytics/calibration/ (T2)", () => {
  it("renders the T2 blocks in order with a status line", () => {
    render(<CalibrationPage />);
    const h2 = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    const want = ["Verdict table", "In play, after the data repair", "Older in-play results, kept as a record", "Reliability diagrams with game-cluster intervals", "Brier decomposition", "Sharpness", "Coverage", "Inspectors", "Limitations"];
    expect(h2.filter((t) => want.includes(t ?? ""))).toEqual(want);
    expect(screen.getByTestId("status-line")).toHaveTextContent(/worse than the closing price on \d+ of \d+ pregame rows/);
    // the older in-play rows describe recordings that were later repaired: the opening must not count them
    expect(screen.getByTestId("status-line")).not.toHaveTextContent("in-play");
  });

  it("the intro verdict sentence is computed from CANONICAL_FIGURES, in plain words", () => {
    render(<CalibrationPage />);
    const rows = canon.figures.filter((f) => f.metric === "Brier" && f.model != null && f.close != null).sort((a, b) => (b.n ?? 0) - (a.n ?? 0));
    const pregame = rows.filter((f) => f.n_unit !== "games");
    expect(pregame.length).toBeGreaterThan(0);
    const want = `Verdict. Before the game, against the closing price with the margin removed: ${clauses(pregame)}. The soccer row is provisional: see note 1 under the table. ` +
      "Every row of the verdict table is scored by Brier score (lower is better) and shows its number of games, 95% interval, date and source.";
    const intro = screen.getByTestId("calibration-intro");
    expect(prose(intro)).toBe(want);
    // each plain verdict keeps its packet code in the title
    const labels = [...intro.querySelectorAll("[data-verdict]")];
    expect(labels.length).toBeGreaterThan(0);
    for (const el of labels) expect(el.getAttribute("title")).toMatch(new RegExp(`^${el.getAttribute("data-verdict")}: `));
  });

  it("prints the repaired in-play scores with gaps, games and no invented baseline or interval", () => {
    const { container } = render(<CalibrationPage />);
    const published = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/calibration_by_market_type.json"), "utf-8")).market_types;
    for (const id of ["mlb_moneyline", "soccer_match"]) {
      const cells = [...container.querySelectorAll(`[data-market="${id}"] td`)].map((cell) => cell.textContent);
      const row = published[id];
      expect(cells.slice(2, 7)).toEqual([String(row.n_files), row.n_rows.toLocaleString("en-US"), row.model_brier.toFixed(4), row.market_brier.toFixed(4), `+${row.brier_gap_model_minus_market.toFixed(4)}`]);
    }
    const summary = within(screen.getByRole("region", { name: "In-play scores after the repair, scrollable table" }));
    const totals = summary.getAllByRole("row").map((r) => within(r).queryAllByRole("cell").map((c) => c.textContent)).filter((c) => c.length);
    expect(totals.find((c) => c[0] === "MLB" && c[4] === "Not scored")?.[7]).toBe("Not scored");
    expect(totals.find((c) => c[0] === "International soccer")?.[7]).toBe("0.2156");
    expect(document.querySelector('[data-key="soccer_ingame_vs_kalshi_mid"]')).toHaveTextContent("before repair");
  });

  it("no verdict code appears outside a VerdictLabel", () => {
    const { container } = render(<CalibrationPage />);
    expect(prose(container)).toMatch(VERDICT_WORD); // the page does print verdicts
    expect(prose(container, ".ev-verdict")).not.toMatch(VERDICT_WORD);
  });

  it("every verdict-table row is a full metric block with a packet verdict", () => {
    const { container } = render(<CalibrationPage />);
    const rows = [...container.querySelectorAll("tr.metric")] as HTMLElement[];
    expect(rows.length).toBeGreaterThanOrEqual(3);
    const ns = rows.map((r) => Number(r.querySelector('[data-role="n"]')!.textContent!.replace(/,/g, "")));
    expect(ns).toEqual([...ns].sort((a, b) => b - a));
    for (const r of rows) {
      for (const role of ["verdict", "n", "interval", "asof", "receipt"]) expect(r.querySelector(`[data-role="${role}"]`)).not.toBeNull();
      expect(PACKET_VERDICTS as readonly string[]).toContain(r.querySelector('[data-role="verdict"] [data-verdict]')!.getAttribute("data-verdict"));
      // Soccer draws are graded 0.5, so a constant 50% forecast does not score 0.2500 on the in-play soccer row.
      if (!r.dataset.key!.startsWith("soccer_ingame")) expect(r.textContent).toContain("0.2500");
      // said once, in the column head, and not again in every cell
      expect(r.textContent).not.toMatch(/lower is better/);
      expect(r.closest("table")!.querySelector("thead")!.textContent).toMatch(/lower is better/);
    }
    // In-play rows carry the packet code BEHIND, not TRAILS_CLOSE, and name the in-play price.
    const inplay = rows.filter((r) => r.textContent!.includes("Kalshi in-play mid"));
    expect(inplay.length).toBeGreaterThan(0);
    for (const r of inplay) {
      expect(r.querySelector('[data-role="verdict"] [data-verdict]')!.getAttribute("data-verdict")).toBe("BEHIND");
      expect(r.querySelector('[data-role="verdict"]')!.textContent).toBe("worse than the in-play price");
    }
  });

  it("NBA prose reads cannot tell; the 227-game in-play row carries the licensed caveat and links", () => {
    const { container } = render(<CalibrationPage />);
    const intro = prose(screen.getByTestId("calibration-intro"));
    expect(intro).toContain("NBA moneyline: cannot tell (the interval includes zero)");
    expect(intro).not.toContain("MATCHES_CLOSE");
    const row = container.querySelector('tr[data-key="mlb_ingame_vs_kalshi_mid"]')!;
    expect(row.querySelector('[data-role="caveat-ref"] a')!.getAttribute("href")).toBe("#ingame-join-caveat");
    const note = container.querySelector("#ingame-join-caveat")!;
    expect(note.textContent).toContain("Measured 2026-09-14 on the 227-game corpus that later failed the join-integrity check; the 178-game segmented revision keeps the verdict BEHIND.");
    const hrefs = [...note.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    // next/link may prefix the basePath and drop the trailing slash in jsdom
    expect(hrefs.some((h) => /\/analytics\/findings\/ingame-join-integrity\/?$/.test(h ?? ""))).toBe(true);
    expect(hrefs.some((h) => h!.endsWith("docs/papers/INPLAY_LATENCY_2026.md"))).toBe(true);
    const soccer = container.querySelector('tr[data-key="soccer_ingame_vs_kalshi_mid"]')!;
    expect(soccer.querySelector('[data-role="caveat-ref"] a')!.getAttribute("href")).toBe("#soccer-join-note");
    expect(container.querySelector("#soccer-join-note")!.textContent).toContain("Measured before the join-integrity repair; not re-established after it.");
  });

  it("says which parts compare with a market and whether each pregame sample could tell", () => {
    const { container } = render(<CalibrationPage />);
    const guide = screen.getByRole("heading", { name: "Which numbers compare with a market" }).closest("section")!;
    expect(within(guide).getAllByRole("cell", { name: /^Yes/ })).toHaveLength(3);
    expect(within(guide).getAllByRole("cell", { name: "No" })).toHaveLength(2);
    const sized = (canon.figures as Array<Fig & { gap?: number; mde?: number }>).filter((f) => f.metric === "Brier" && f.mde != null);
    expect(container.querySelectorAll("[data-power-key]")).toHaveLength(sized.length);
    for (const f of sized) {
      const row = container.querySelector(`[data-power-key="${f.key}"]`)!;
      expect(row).toHaveTextContent(f.mde!.toFixed(4));
      expect(row).toHaveTextContent(f.ci95![0] > 0 || f.ci95![1] < 0 ? "the gap is resolved" : "cannot tell");
    }
    const answer = screen.getByRole("region", { name: "The answer in short" });
    // The opening counts pregame rows only: the in-play rows describe recordings that were later repaired.
    const pregame = canon.figures.filter((f) => f.metric === "Brier" && f.ci95 && f.n_unit !== "games");
    expect(answer).toHaveTextContent(`No. In ${pregame.filter((f) => f.ci95![0] > 0).length} of the ${pregame.length} comparisons made before the game`);
    expect(answer).toHaveTextContent("Soccer O/U 2.5, provisional");
    expect(answer).toHaveTextContent(/repaired recordings, the model also scores worse than the market \(MLB 0\.\d{4} against 0\.\d{4}, 178 games/);
    for (const [key, id, words] of [["soccer_ou25_pregame_vs_close", "soccer-provisional-note", "Provisional."], ["nba_ml_pregame_vs_close_shin", "nba-price-note", "capture time is unverified"]]) {
      expect(container.querySelector(`tr[data-key="${key}"] [data-role="caveat-ref"] a`)!.getAttribute("href")).toBe(`#${id}`);
      expect(container.querySelector(`#${id}`)).toHaveTextContent(words);
    }
    // the two soccer baselines still come out of the regeneration receipt as published
    expect(container).toHaveTextContent("0.1846 (constant 50%, before repair");
  });

  it("shows the pregame chart before the contents list and folds the reference tables without losing them", () => {
    const { container } = render(<CalibrationPage />);
    const chart = container.querySelector('[data-chart="pregame-gaps"]')!;
    const contents = screen.getByRole("navigation", { name: "On this page" });
    expect(chart.compareDocumentPosition(contents) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const folds = [...container.querySelectorAll("details.fold")];
    for (const id of ["ingame-join-caveat", "verdict-words-h", "sample-size-h"]) expect(folds.some((fold) => fold.querySelector(`#${id}`)), id).toBe(true);
    for (const fold of folds) expect(fold.querySelector("summary")!.textContent!.length).toBeGreaterThan(10);
  });

  it("prints a Limitations block with at least three bullets and no banned copy", () => {
    const { container } = render(<CalibrationPage />);
    const limits = screen.getByRole("heading", { name: "Limitations" }).closest("section")!;
    expect(within(limits).getAllByRole("listitem").length).toBeGreaterThanOrEqual(3);
    const txt = container.textContent ?? "";
    expect(BANNED_COPY.test(txt)).toBe(false);
    for (const t of RETRACTED_TOKENS) expect(txt).not.toContain(t);
  });
});

describe("decompose (binned Murphy)", () => {
  it("reliability - resolution + uncertainty reproduces Brier for a perfectly binned forecast", () => {
    const bin = (p: number, y: number, n: number) => ({ binLo: 0, binHi: 1, meanP: p, meanY: y, meanYCi: [null, null] as const, gap: null, gapCi: [null, null] as const, n, nGames: 1, lowN: false });
    const d = decompose([bin(0.2, 0.25, 100), bin(0.8, 0.75, 100)])!;
    expect(d.reliability).toBeCloseTo(0.0025, 6);
    expect(d.uncertainty).toBeCloseTo(0.25, 6);
    expect(d.resolution).toBeCloseTo(0.0625, 6);
    expect(d.total).toBeCloseTo(0.19, 6);
    expect(decompose([])).toBeNull();
  });
});
