import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PACKET_VERDICTS, BANNED_COPY, RETRACTED_TOKENS } from "@/lib/packetVerdicts";

// Home (/) -- the first-screen contract (DESIGN_PRINCIPLES P2.1-P2.4).

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

import Home from "../page";

const canon = JSON.parse(readFileSync(join(process.cwd(), "../docs/evidence/CANONICAL_FIGURES.json"), "utf-8"));

describe("Home (/) first screen", () => {
  it("states the one-sentence what-this-is", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(
      /calibrated sports forecaster that publishes its own scorecard against the market/i);
  });

  it("leads with the verdict in plain words, then the scoring rule and reference as glossary terms", () => {
    render(<Home />);
    const verdict = screen.getByTestId("home-h2");
    expect(verdict.textContent).toMatch(/^\s*Pregame vs the devigged close:/);
    expect(verdict.textContent).not.toMatch(/within noise/i);
    expect(screen.getByRole("button", { name: "Brier score" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "devigged close" })).toBeTruthy();
    expect(verdict.nextElementSibling!.textContent).toMatch(/To check a number, open its receipt or the truth source/);
  });

  it("headline verdict rows come from CANONICAL_FIGURES, largest n first, each a full metric block", () => {
    const { container } = render(<Home />);
    const blocks = [...container.querySelectorAll("li.metric")] as HTMLElement[];
    expect(blocks.map((b) => b.dataset.key)).toEqual([
      "mlb_ml_pregame_vs_close", "soccer_ou25_pregame_vs_close", "nba_ml_pregame_vs_close_shin"]);
    for (const b of blocks) {
      const f = canon.figures.find((x: { key: string }) => x.key === b.dataset.key);
      for (const role of ["verdict", "n", "interval", "asof", "receipt"]) {
        expect(b.querySelector(`[data-role="${role}"]`), `${f.key} ${role}`).not.toBeNull();
      }
      expect(b.querySelector('[data-role="verdict"]')!.textContent).toBe(f.verdict);
      expect(b.textContent).toContain(f.model.toFixed(4));
      expect(b.textContent).toContain(f.as_of);
      expect(b.textContent).toMatch(/lower is better/);
    }
    // NBA: 0.1735 vs 0.1666 at n=372, MATCHES_CLOSE + UNDERPOWERED qualifier.
    expect(blocks[2].textContent).toMatch(/0\.1735 model vs 0\.1666 close/);
    expect(blocks[2].textContent).toMatch(/n = 372/);
    expect(blocks[2].querySelector('[data-role="qualifier"]')!.textContent).toBe("UNDERPOWERED");
  });

  it("every verdict slot in the first screen uses a packet word", () => {
    const { container } = render(<Home />);
    const slots = container.querySelectorAll('#results [data-role="verdict"], #results [data-role="qualifier"]');
    expect(slots.length).toBeGreaterThan(3);
    for (const el of slots) expect(PACKET_VERDICTS as readonly string[]).toContain(el.textContent);
  });

  it("gives each pregame result one plain line with n and interval, and no verdict code, on the first screen", () => {
    const { container } = render(<Home />);
    const first = container.querySelector("section")!;
    for (const code of PACKET_VERDICTS) expect(first.textContent).not.toContain(code);
    expect(within(first).getByRole("link", { name: "Five-minute tour" }).getAttribute("href")).toBe("/start/");
    const lines = within(screen.getByTestId("result-lines")).getAllByRole("listitem").map((l) => l.textContent!);
    expect(lines).toHaveLength(3);
    const f4 = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(4);
    ["mlb_ml_pregame_vs_close", "soccer_ou25_pregame_vs_close", "nba_ml_pregame_vs_close_shin"].forEach((key, i) => {
      const f = canon.figures.find((x: { key: string }) => x.key === key);
      expect(lines[i]).toContain(`${f4(f.ci95[0])} to ${f4(f.ci95[1])}`);
      expect(lines[i]).toContain(`${f.n.toLocaleString("en-US")} games`);
      expect(lines[i]).toMatch(f.verdict === "TRAILS_CLOSE" ? /trails the close/ : /cannot tell, sample too small/);
    });
    expect(screen.getByTestId("home-plain").textContent).toMatch(/No model here scored better than that price/);
  });

  it("shows the forward series status with a receipt, and the what-this-is-not block", () => {
    render(<Home />);
    const fwd = screen.getByTestId("forward-status");
    expect(fwd.textContent).toMatch(/started on 2026-10-06\. The published record\s+ends on the date below and has no calibration verdict yet/);
    expect(within(fwd).getByRole("button", { name: /show receipt/ })).toBeTruthy();
    expect(screen.getByTestId("not-claimed").textContent).toMatch(/paper units only/);
  });

  it("names the capture day on the board button in the static snapshot", async () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "snapshot");
    vi.resetModules();
    const { default: SnapshotHome } = await import("../page");
    render(<SnapshotHome />);
    expect(screen.getByRole("link", { name: "See the archived game board (2026-07-16)" }).getAttribute("href")).toBe("/games/");
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("has exactly two primary actions and a byline with contact", () => {
    render(<Home />);
    const evidence = screen.getByRole("link", { name: "Read the evidence" });
    const board = screen.getByRole("link", { name: "See the game board" });
    expect(evidence.getAttribute("href")).toBe("/evidence/");
    expect(board.getAttribute("href")).toBe("/games/");
    const primary = screen.getAllByRole("link").filter((a) => /\bbg-primary\b/.test(a.className));
    expect(primary.map((a) => a.textContent)).toEqual(["Explore football tracking", "Check the forecasts"]);
    expect(primary[0].compareDocumentPosition(screen.getByTestId("home-h2")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("link", { name: /See the map and its checks/ }).querySelector("img")).not.toBeNull();
    expect(within(screen.getByTestId("byline")).getByRole("link", { name: /@/ }).getAttribute("href"))
      .toMatch(/^mailto:/);
    const byline = screen.getByTestId("byline").textContent ?? "";
    expect(screen.getByTestId("byline-roles").textContent).toBe(
      "Open to data-science / forecasting, quant-research, ML-engineering and analytics-engineering roles.");
    expect(byline.indexOf("roles.")).toBeLessThan(byline.indexOf("Education:"));
    expect(within(screen.getByTestId("byline")).queryByRole("link", { name: /resume/i })).toBeNull();
  });

  it("no banned copy or retracted figure outside the what-this-is-not block", () => {
    const { container } = render(<Home />);
    container.querySelector('[data-testid="not-claimed"]')!.remove();
    const txt = container.textContent ?? "";
    expect(BANNED_COPY.test(txt)).toBe(false);
    for (const t of RETRACTED_TOKENS) expect(txt).not.toContain(t);
  });
});
