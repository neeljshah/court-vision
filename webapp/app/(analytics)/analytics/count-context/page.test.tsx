import { fireEvent, render, screen, within } from "@testing-library/react";
import note from "@/public/data/insights/mlb_count_leverage.json";
import source from "@/public/data/showcase/mlb_count_leverage.json";
import { describe, expect, it } from "vitest";
import CountContextPage from "./page";

describe("CountContextPage", () => {
  it("separates the two FF shares and the zone rate as the selected count changes", () => {
    render(<CountContextPage />);
    fireEvent.click(screen.getByRole("button", { name: "Top pitch share" }));
    expect(screen.getByText(/only pitches with a recorded pitch type/)).toBeVisible();
    for (const [id, typed, all, zone, n] of [
      ["3-0", "65.12%", "60.6%", "62.93%", "7,457"],
      ["0-0", "32.77%", "32.6%", "55.03%", "178,407"],
    ]) {
      fireEvent.click(screen.getByRole("button", { name: "Use count " + id + ", " + typed }));
      const details = screen.getByRole("region", { name: "Count " + id + " details" });
      expect(within(details).getByText("Top share of recorded types").nextElementSibling).toHaveTextContent(typed);
      expect(within(details).getByText("Top share of all pitches").nextElementSibling).toHaveTextContent(all);
      expect(within(details).getByText("In-zone rate").nextElementSibling).toHaveTextContent(zone);
      expect(details).toHaveTextContent("all " + n + " pitches");
      expect(details).toHaveTextContent("2025-09-28");
      expect(within(details).getByRole("link", { name: id + " profile" }))
        .toHaveAttribute("href", "/analytics/players/mlb_pitch/" + id.replace("-", "_"));
    }
    expect(screen.getByRole("region", { name: "Count comparison" })).toHaveTextContent("-32.35 pp");
  });

  it("keeps the 3-0 module headline scoped to its two published samples", () => {
    const row = source.by_exact_count.find(item => item.balls === 3 && item.strikes === 0)!;
    expect(row.top_pitch_type).toBe("FF");
    expect(note.headline_insight).toContain(row.top_pitch_pct + "% of pitches with a recorded type");
    expect(note.headline_insight).toContain("Across all pitch types, " + (100 * row.in_zone_rate).toFixed(2) + "%");
    expect(note.headline_insight).toContain("with a recorded zone");
    expect(note.cited.map(cite => cite.value)).toEqual([row.top_pitch_pct, row.in_zone_rate, row.top_pitch_type, source.n_pitches_total]);
  });

  it("renders the published count-context analysis", () => {
    render(<CountContextPage />);
    expect(screen.getByRole("heading", { name: "Pitch profiles for every count." })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Exact MLB count explorer" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Use count / })).toHaveLength(12);
    expect(screen.getByRole("region", { name: "Pitcher behind pitch mix table" })).toBeInTheDocument();
  });
});
