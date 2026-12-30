import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getLabData } from "@/lib/analytics/labData";
import { labComparisonPolicy } from "@/lib/analytics/labComparisonPolicy";
import { analysisRanges, labCatalog, MIN_ROWS } from "@/lib/analytics/measurementRanges";
import { getResearchAnalyses } from "@/lib/analytics/researchData";
import { researchComparisonPolicy } from "@/lib/analytics/researchComparisonPolicy";
import { AnalysisRanges } from "./AnalysisRanges";
import { LabCatalog } from "./LabCatalog";

describe("measurement ranges", () => {
  const data = getLabData(), rows = labCatalog(data);

  it("lists every lab dataset and never pools rows that may not be compared", () => {
    render(<LabCatalog rows={rows} />);
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(data.datasets.length + 1);
    data.datasets.forEach((dataset, i) => {
      if (!dataset.rows.length || !labComparisonPolicy(dataset.rows).compatible) { expect(rows[i].range).toBeNull(); expect(rows[i].reason).not.toBe(""); }
    });
    expect(rows.some(row => row.range)).toBe(true);
  });

  it("orders each range and splits mixed analyses by population", () => {
    const analyses = getResearchAnalyses();
    let drawn = 0;
    for (const analysis of analyses) {
      const { byPopulation, rows: ranges } = analysisRanges(analysis);
      if (!researchComparisonPolicy(analysis.rows, analysis).compatible && ranges.length) expect(byPopulation, analysis.id).toBe(true);
      expect(new Set(ranges.map(range => range.id)).size, analysis.id).toBe(ranges.length);
      for (const { summary: s } of ranges) expect(s.measured >= MIN_ROWS && s.min! <= s.q1! && s.q1! <= s.median! && s.median! <= s.q3! && s.q3! <= s.max!, analysis.id).toBe(true);
      drawn += Number(ranges.length > 0);
    }
    expect(drawn).toBeGreaterThan(analyses.length / 2);
    render(<AnalysisRanges analysis={analyses.find(analysis => analysisRanges(analysis).rows.length)!} />);
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("draws no line over different shot types, grid inputs or selected lists", () => {
    const of = (id: string) => analysisRanges(getResearchAnalyses().find(analysis => analysis.id === id)!).rows;
    expect(of("nba-venue-shooting-gap")).toEqual([]);
    expect(of("nba-on-off-net-rating-by-player")).toEqual([]);
    const pace = of("pace-variance-favorite-probability");
    expect(pace).toHaveLength(3);
    expect(new Set(pace.map(row => row.field.key))).toEqual(new Set(["favorite_win_probability"]));
    expect(of("mlb-count-state-atlas-measurements").map(row => row.field.key)).not.toContain("balls");
  });

  it("names the season of an end whose label occurs in several seasons", () => {
    const ends = analysisRanges(getResearchAnalyses().find(analysis => analysis.id === "nba-schedule-compression-profile")!).rows;
    expect(ends.length).toBeGreaterThan(0);
    ends.forEach(row => { expect(row.lowest).toMatch(/ \(20\d\d-\d\d\)$/); expect(row.highest).toMatch(/ \(20\d\d-\d\d\)$/); });
  });

  it("shows no median for a dataset that publishes only its top and bottom rows", () => {
    const partial = rows.filter(row => row.extremesOf !== null);
    expect(partial.map(row => row.id)).toEqual(expect.arrayContaining(["nba-consistency", "lineup-synergy", "tennis-atp_career-clay"]));
    render(<LabCatalog rows={partial} />);
    expect(screen.getAllByText(/top and bottom rows only, out of/)).toHaveLength(partial.length);
    expect(document.querySelector(".range-strip")).toBeNull();
  });
});
