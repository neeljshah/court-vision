import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getBasketballDepthResearch } from "@/lib/analytics/researchBasketballDepth";
import { buildLabCSV } from "../lab/LabTable";
import ResearchDetail from "./ResearchDetail";
import { TrueShootingSplits } from "./TrueShootingSplits";

const analysis = getBasketballDepthResearch().find(a => a.id === "nba-context-ts-dominant-gap")!;
const player = analysis.rows[0];

describe("selected true shooting splits", () => {
  it("keeps saved player links and exposes the six rates with the right samples", () => {
    window.history.replaceState(null, "", "/analytics/research/nba-context-ts-dominant-gap/?metric=rest_gap&row=context-0&group=Top+50+by+total+minutes");
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(screen.getByRole("combobox", { name: "Measurement" })).toHaveValue("rest_gap");
    expect(screen.getByRole("combobox", { name: "Widest split" })).toHaveValue("all");
    const panel = screen.getByRole("region", { name: "Selected measurement" });
    expect(panel).toHaveTextContent("Payton Pritchard");
    expect(panel).not.toHaveTextContent("2+ days rest");
    const schedule = within(panel).getByRole("article", { name: "Team schedule" });
    expect(schedule).toHaveTextContent("Widest +5.97 pp");
    expect(schedule).toHaveTextContent("1 day apart65.36%40");
    expect(schedule).toHaveTextContent("2+ days apart59.39%198");
    expect(schedule).toHaveTextContent("3 games outside this split");
    expect(within(panel).getByRole("article", { name: "Opponent tier" })).toHaveTextContent("84 games outside this split");
    expect(within(panel).getByRole("article", { name: "Venue" })).toHaveTextContent("0 games outside this split");
    fireEvent.change(screen.getByRole("combobox", { name: "Widest split" }), { target: { value: "Opponent tier" } });
    expect(screen.queryByRole("region", { name: "Selected measurement" })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("20 matching rows");
  });

  it("does not turn unknown coverage into an exclusion count", () => {
    render(<TrueShootingSplits row={{ ...player, values: { ...player.values, b2b_n: null, b2b_ts: null, rest_gap: null } }} />);
    const article = screen.getByRole("article", { name: "Team schedule" });
    expect(article).toHaveTextContent("Unavailable");
    expect(article).not.toHaveTextContent("games outside");
  });

  it("exports window, group, raw fractions and exact side paths", () => {
    const csv = buildLabCSV(analysis, [player]);
    expect(csv).toContain('"Payton Pritchard","Team schedule"');
    expect(csv).toContain("0.6536,40,0.5939,198");
    expect(csv).toContain("players[0].splits.rest.rest2plus.n");
    expect(csv).toContain("2023-24, 2024-25, 2025-26");
    expect(csv).not.toContain("2+ days rest");
  });
});
