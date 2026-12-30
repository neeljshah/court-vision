// The drawn parts of /how-it-works/: the chain's figures are the canonical ones and the ten-group
// chart is the scorer output printed in the public data card.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { figure, headlineFigures } from "@/lib/canonicalFigures.server";
import HowItWorksPage from "@/app/(terminal)/how-it-works/page";
import { HoldoutChart } from "../HoldoutChart";
import { loadHoldout, parseHoldout, reach, worstMiss } from "../holdoutBins.server";

describe("how-it-works drawings", () => {
  it("chain: five steps, the games of the headline comparisons, and both gap charts", () => {
    const { container } = render(<HowItWorksPage />);
    const steps = within(screen.getByTestId("chain")).getAllByRole("listitem");
    expect(steps).toHaveLength(5);
    const games = headlineFigures().reduce((s, f) => s + f.n!, 0);
    expect(steps[4].textContent).toContain(`${games.toLocaleString("en-US")} games`);
    expect(screen.getAllByTestId("gap-strip")).toHaveLength(5);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    for (const a of within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("link")) {
      expect(container.querySelector(a.getAttribute("href")!), a.textContent!).not.toBeNull();
    }
  });

  it("holdout: the card agrees with the canonical row, and the chart draws all twenty groups", () => {
    const d = loadHoldout();
    const f = figure("soccer_ou25_pregame_vs_close")!;
    expect(d.n).toBe(f.n);
    expect(d.model_brier.toFixed(4)).toBe(f.model!.toFixed(4));
    expect(d.reliability.model.reduce((s, b) => s + b.count, 0)).toBe(d.n);
    const { container } = render(<HoldoutChart />);
    const svg = container.querySelector("svg")!;
    expect(svg.querySelectorAll("circle, rect")).toHaveLength(20);
    expect(reach([{ mean_p: 0.4, observed_rate: 0.5, count: 1 }, { mean_p: 0.6, observed_rate: 0.6, count: 1 }])).toEqual([0.4, 0.6]);
    expect(worstMiss([{ mean_p: 0.4, observed_rate: 0.5, count: 1 }])).toBeCloseTo(0.1);
    expect(() => parseHoldout("no block")).toThrow();
  });
});
