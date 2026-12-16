import { readFileSync } from "node:fs";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RawManifest } from "@/lib/analytics/comparisonData";
import { CompareExperience } from "./CompareExperience";

const published = JSON.parse(readFileSync("public/data/showcase/atlas_soccer_manifest.json", "utf8")) as RawManifest;
const soccer = { entries: published.entries!.filter((entry) => ["Barcelona", "Liverpool", "Arsenal", "Lille"].includes(entry.entity)) };
const nba = { entries: [
  { entity: "Alpha", card_path: "atlas/alpha.png", key_numbers: { career_pts_per36: 10 } },
  { entity: "Beta", card_path: "atlas/beta.png", key_numbers: { career_pts_per36: 14 } },
] };
const metadata = { packs: {} };

describe("Soccer comparison navigation", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/analytics/compare/?pack=soccer&a=barcelona&b=liverpool");
    vi.stubGlobal("fetch", vi.fn((url: string) => Promise.resolve({ ok: true, json: async () =>
      url.includes("atlas_soccer_manifest") ? soccer : url.includes("atlas_nba_manifest") ? nba : metadata,
    })));
  });

  it("loads published venue values from a shared pair URL and keeps them attached to the club when swapped", async () => {
    const view = render(<CompareExperience />);
    const panel = await screen.findByRole("region", { name: "Home and away form" });
    expect(screen.getByLabelText("Profile A")).toHaveValue("Barcelona");
    expect(screen.getByLabelText("Profile B")).toHaveValue("Liverpool");
    expect(within(panel).getByRole("img", { name: /Barcelona.*Home.*3\.0/ })).toBeInTheDocument();
    expect(within(panel).getByRole("img", { name: /Liverpool.*Away.*1\.1/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Swap profile A and profile B" }));
    await waitFor(() => expect(window.location.search).toContain("a=liverpool&b=barcelona"));
    expect(screen.getByLabelText("Profile A")).toHaveValue("Liverpool");
    expect(within(panel).getByRole("img", { name: /Barcelona.*Home.*3\.0/ })).toBeInTheDocument();
    view.unmount();
    render(<CompareExperience />);
    await screen.findByRole("region", { name: "Home and away form" });
    expect(screen.getByLabelText("Profile A")).toHaveValue("Liverpool");
    expect(screen.getByLabelText("Profile B")).toHaveValue("Barcelona");
  });

  it("shows how two clubs earned the same points and keeps their records attached on swap", async () => {
    window.history.replaceState(null, "", "/analytics/compare/?pack=soccer&a=arsenal&b=lille");
    render(<CompareExperience />);
    const panel = await screen.findByRole("region", { name: "Results over 10 prior matches" });
    const rows = () => within(panel).getAllByRole("row").map(row =>
      Array.from(row.querySelectorAll("th,td"), cell => cell.textContent));
    expect(rows()).toEqual([
      ["Result", "Arsenal", "Lille"], ["Wins", "8", "7"], ["Draws", "0", "3"],
      ["Losses", "2", "0"], ["Points", "24", "24"],
    ]);
    expect(panel).toHaveTextContent("latest recorded match");
    expect(panel).toHaveTextContent("2026-07-18");
    fireEvent.click(within(panel).getByText("How the record is calculated"));
    expect(within(panel).getByRole("link", { name: "Soccer atlas (JSON)" })).toHaveAttribute("href", expect.stringContaining("atlas_soccer_manifest.json"));
    fireEvent.click(screen.getByRole("button", { name: "Swap profile A and profile B" }));
    expect(rows()).toEqual([
      ["Result", "Lille", "Arsenal"], ["Wins", "7", "8"], ["Draws", "3", "0"],
      ["Losses", "0", "2"], ["Points", "24", "24"],
    ]);
  });

  it("removes the soccer venue view when selecting another sport", async () => {
    render(<CompareExperience />);
    await screen.findByRole("region", { name: "Home and away form" });
    fireEvent.click(screen.getByRole("button", { name: "Basketball" }));
    await waitFor(() => expect(screen.getByLabelText("Profile A")).toHaveValue("Alpha"));
    expect(screen.queryByRole("region", { name: "Home and away form" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Results over 10 prior matches" })).not.toBeInTheDocument();
    expect(window.location.search).toContain("pack=nba_players");
    expect(window.location.search).not.toContain("barcelona");
  });
});
