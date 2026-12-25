import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import grid from "@/public/data/showcase/nba_matchup_grid.json";
import atlas from "@/public/data/showcase/atlas_nba_teams_manifest.json";
import { TeamMeetings } from "./TeamMeetings";
import { CompareExperience } from "./CompareExperience";

const sourceHref = "/data/showcase/nba_matchup_grid.json";
const panel = () => screen.getByRole("region", { name: "Head-to-head scoring" });
const response = (value: unknown) => ({ ok: true, json: async () => value });

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

it("loads the grid only once and reverses the margin with the selected teams", async () => {
  window.history.replaceState(null, "", "/analytics/compare/?pack=nba_teams&a=bos&b=den");
  const fetcher = vi.fn(async (url: string) => response(url === sourceHref ? grid
    : url.endsWith("atlas_nba_teams_manifest.json") ? atlas : { packs: {} }));
  vi.stubGlobal("fetch", fetcher);
  render(<CompareExperience />);
  await waitFor(() => expect(panel()).toHaveTextContent("212.33"));
  expect(panel()).toHaveTextContent("Recorded meetings6");
  expect(panel()).toHaveTextContent("BOS minus DEN-2.00");
  expect(panel()).toHaveTextContent("BOS points per game105.17631 points in all");
  expect(panel()).toHaveTextContent("DEN points per game107.17643 points in all");
  expect(panel()).toHaveTextContent("2023-24, 2024-25, 2025-26");
  expect(panel()).toHaveTextContent("2026-04-12");
  fireEvent.click(screen.getByRole("button", { name: "Swap profile A and profile B" }));
  expect(panel()).toHaveTextContent("DEN minus BOS+2.00");
  expect(within(panel()).getAllByRole("term")[0]).toHaveTextContent("DEN points per game");
  expect(panel()).toHaveTextContent("DEN points per game107.17643 points in all");
  expect(panel()).toHaveTextContent("BOS points per game105.17631 points in all");
  expect(panel()).toHaveTextContent("212.33");
  expect(panel()).toHaveTextContent("Recorded meetings6");
  expect(fetcher.mock.calls.filter(([url]) => url === sourceHref)).toHaveLength(1);
  fireEvent.click(within(panel()).getByText("How the games were counted"));
  expect(within(panel()).getByRole("link", { name: "Matchup grid (JSON)" })).toHaveAttribute("href", sourceHref);
  expect(panel()).toHaveTextContent("at least 2 meetings");
});

it("uses the latest selection on a delayed response and preserves an observed zero", async () => {
  let finish!: (value: unknown) => void;
  vi.stubGlobal("fetch", vi.fn(() => new Promise(resolve => { finish = resolve; })));
  const { rerender } = render(<TeamMeetings a="DEN" b="BOS" sourceHref={sourceHref} />);
  rerender(<TeamMeetings a="ATL" b="GSW" sourceHref={sourceHref} />);
  await act(async () => finish(response(grid)));
  expect(panel()).toHaveTextContent("ATL minus GSW0.00");
  expect(panel()).toHaveTextContent("ATL points per game120.67724 points in all");
  expect(panel()).toHaveTextContent("GSW points per game120.67724 points in all");
  expect(panel()).toHaveTextContent("241.33");
  expect(panel()).not.toHaveTextContent("212.33");
  rerender(<TeamMeetings a="DEN" b="unknown" sourceHref={sourceHref} />);
  expect(panel()).toHaveTextContent("No verified meeting totals");
  expect(panel()).not.toHaveTextContent("241.33");
});

it("reports a failed grid separately and retries without inventing a missing margin", async () => {
  const partial = { ...grid, pairings: grid.pairings.map(item => ({ ...item, mean_margin: null })) };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce(response(partial)));
  render(<TeamMeetings a="BOS" b="DEN" sourceHref={sourceHref} />);
  fireEvent.click(await screen.findByRole("button", { name: "Retry matchup" }));
  expect(await within(panel()).findByText("212.33")).toBeVisible();
  expect(panel()).toHaveTextContent("BOS minus DENUnavailable");
  expect(panel()).toHaveTextContent("do not establish separate scoring averages");
  expect(panel()).not.toHaveTextContent("points in all");
  expect(panel()).not.toHaveTextContent("margin is zero");
});
