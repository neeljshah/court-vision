import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ResearchIndexPage, { metadata } from "@/app/(analytics)/analytics/research/page";
import { getResearchAnalyses } from "@/lib/analytics/researchData";
import { researchGroups, analysisDay, sourceState } from "./ResearchIndex";

const analyses = getResearchAnalyses();

describe("research index", () => {
  it("lists every analysis once, linked, with its rows", () => {
    const { container } = render(<ResearchIndexPage />);
    const cards = [...container.querySelectorAll(".an-card")];
    expect(cards).toHaveLength(analyses.length);
    const hrefs = cards.map(card => card.querySelector("a")!.getAttribute("href")!.replace(/\/$/, ""));
    expect([...hrefs].sort()).toEqual(analyses.map(analysis => `/analytics/research/${analysis.id}`).sort());
    const atlas = analyses.find(analysis => analysis.id === "nba-player-atlas-measurements")!;
    expect(cards[hrefs.indexOf(`/analytics/research/${atlas.id}`)]).toHaveTextContent(`${atlas.rows.length} rows, dated 2026-04-12`);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("says which analyses are simulated, and calls none a forecast", () => {
    const simulated = analyses.filter(analysis => /simulation|scenario/i.test(`${analysis.status} ${analysis.description}`));
    expect(simulated.map(analysis => analysis.id).sort()).toEqual(["pace-variance-favorite-probability", "star-removal-team-win-probability"]);
    expect(analyses.filter(analysis => analysis.category === "Counterfactual context")).toEqual(simulated);
    const { container } = render(<ResearchIndexPage />);
    expect(container.querySelector(".an-lede-top")).toHaveTextContent(`Most describe past games. Simulated scenarios, not past games, are in the category \u201cCounterfactual context\u201d: ${simulated.length} of the ${analyses.length}. None is a forecast of a coming game.`);
  });

  it("counts by sport add up, and the sports stand before the mixed group", () => {
    const groups = researchGroups(analyses);
    expect(groups.reduce((sum, group) => sum + group.analyses.length, 0)).toBe(analyses.length);
    expect(groups[0].sport).toBe("nba");
    expect(groups[groups.length - 1].sport).toBe("all");
  });

  it("marks a source under review and never turns a missing date into one", () => {
    const by = (id: string) => analyses.find(analysis => analysis.id === id)!;
    expect(sourceState(by("nba-team-profile-pace-fragility-fatigue-halftime"))).toBe("source under review");
    expect(sourceState(by("brier-skill-score-by-game-phase"))).toBe("source rebuilt");
    expect(sourceState(by("nba-player-atlas-measurements"))).toBeNull();
    expect(analysisDay(by("mlb-pitch-mix-concentration"))).toBeNull();
  });

  it("has a description under 160 characters", () => {
    expect(metadata.description!.length).toBeLessThan(160);
    expect(metadata.description).not.toMatch(/\.\.\.$/);
  });
});
