import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBlowoutTiming } from "@/lib/analytics/blowoutTiming";
import { loadBlowoutTiming } from "@/lib/analytics/blowoutTiming.server";
import published from "@/public/data/showcase/blowout_dynamics.json";

vi.mock("@/lib/analytics/blowoutTiming.server", () => ({ loadBlowoutTiming: vi.fn(() => []) }));

import BlowoutTimingPage from "./page";

describe("BlowoutTimingPage", () => {
  beforeEach(() => vi.mocked(loadBlowoutTiming).mockReturnValue([]));
  it("keeps its reading shell when the published snapshot is unavailable", () => {
    render(<BlowoutTimingPage />);

    expect(screen.getByRole("heading", { level: 1, name: "When was the final margin reached for good?" })).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Reading trail" })).getByText(/Start here:/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse published modules" })).toHaveAttribute("href", expect.stringMatching(/\/analytics\/browse\/?$/));
  });

  it("passes the same source date to the page receipt and both sport captions", () => {
    vi.mocked(loadBlowoutTiming).mockReturnValue(buildBlowoutTiming(published));
    render(<BlowoutTimingPage />);
    const receipt = screen.getByRole("button", { name: "descriptive only Source as of 2026-09-17 -- receipt: descriptive_only" });
    expect(receipt).toHaveTextContent("Source as of 2026-09-17");
    expect(screen.getAllByText("Source as of 2026-09-17")).toHaveLength(3);
    expect(document.body).toHaveTextContent("MLB: 174 of 178 recorded games are used");
    const link = screen.getByRole("link", { name: "NBA: how often a lead held" });
    expect(document.querySelector(link.getAttribute("href")!)).toHaveTextContent("How often did a lead hold in the NBA?");
  });
});
