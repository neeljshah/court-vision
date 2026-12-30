import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getMlbPitchAtlasCohorts } from "@/lib/analytics/atlasResearchCohorts";
import EntitiesIndexPage from "./page";

type Manifest = { entries: Array<{ entity: string; card_path: string; key_numbers: Record<string, unknown>; as_of?: string }> };

function mlbPitchEntries() {
  const raw = readFileSync(join(process.cwd(), "public", "data", "showcase", "atlas_mlb_pitch_manifest.json"), "utf8");
  return (JSON.parse(raw) as Manifest).entries;
}

function calibrationEntries() {
  const raw = readFileSync(join(process.cwd(), "public", "data", "showcase", "atlas_calibration_manifest.json"), "utf8");
  return (JSON.parse(raw) as Manifest).entries;
}

describe("EntitiesIndexPage", () => {
  it("explains the independent match windows beside the soccer table", () => {
    render(<EntitiesIndexPage />);

    const soccer = screen.getByRole("heading", { name: "Soccer teams" }).closest("section")!;
    expect(soccer).toHaveTextContent("10 overall, 10 at home and 10 away");
    expect(soccer).toHaveTextContent("Points per game, prior 10 away");
    expect(soccer).not.toHaveTextContent("matches in last 10");
  });

  it("filters naturally after remount and restores calibration groups when cleared", () => {
    const first = render(<EntitiesIndexPage />);
    first.unmount();
    render(<EntitiesIndexPage />);

    const search = screen.getByRole("searchbox", { name: "Filter entities by name" });
    const checkpoints = screen.getByRole("heading", { name: "Calibration checkpoints" }).closest("section") as HTMLElement;
    const bands = screen.getByRole("heading", { name: "Probability-band calibration" }).closest("section") as HTMLElement;
    const jokicRow = screen.getAllByRole("link", { name: /^Nikola Jokic$/i }).map((link) => link.closest("tr")).find(Boolean) as HTMLElement;
    const bandRow = bands.querySelector("tr[data-name]") as HTMLElement;

    fireEvent.input(search, { target: { value: "jokic" } });
    expect(jokicRow).toBeVisible();
    expect(checkpoints).not.toBeVisible();
    expect(bands).not.toBeVisible();

    fireEvent.input(search, { target: { value: "" } });
    expect(checkpoints).toBeVisible();
    expect(bands).toBeVisible();
    expect(jokicRow).toBeVisible();
    expect(bandRow).toBeVisible();

    fireEvent.input(search, { target: { value: "mlb inning 1" } });
    expect(checkpoints).toBeVisible();
    expect(bands).not.toBeVisible();
    expect(screen.getByRole("row", { name: /^mlb inning 1\s/i })).toBeVisible();

    fireEvent.input(search, { target: { value: "" } });
    expect(checkpoints).toBeVisible();
    expect(bands).toBeVisible();
  });

  it("finds an accented surname by either spelling and keeps its original profile link", () => {
    render(<EntitiesIndexPage />);
    const search = screen.getByRole("searchbox", { name: "Filter entities by name" });
    const link = screen.getByText("Andy Ib\u00e1\u00f1ez").closest("a");
    for (const value of [" IBANEZ ", "Ib\u00e1\u00f1ez", "Iba\u0301n\u0303"]) {
      fireEvent.input(search, { target: { value } });
      expect(link).toBeVisible();
      expect(link).toHaveAttribute("href", "/analytics/players/mlb_batters/andy_ib_ez");
    }
  });

  it("finds an NBA team by its published code as well as its name", () => {
    render(<EntitiesIndexPage />);
    const search = screen.getByRole("searchbox", { name: "Filter entities by name" });
    const teams = screen.getByRole("heading", { name: "NBA teams" }).closest("section") as HTMLElement;
    for (const value of ["GSW", "Golden State"]) {
      fireEvent.input(search, { target: { value } });
      expect(teams).toBeVisible();
      expect(within(teams).getByRole("row", { name: /golden state/i })).toBeVisible();
    }
  });

  it("keeps the sign and size of a value that rounds to zero", () => {
    render(<EntitiesIndexPage />);
    expect(screen.getByRole("link", { name: /^Tomas Berdych/ }).closest("tr")).toHaveTextContent("-0.03 pp");
  });

  it("points each filtered pack at its first matching table and counts all matching rows", () => {
    render(<EntitiesIndexPage />);
    const search = screen.getByRole("searchbox", { name: "Filter entities by name" });
    const jumps = within(screen.getByRole("navigation", { name: "Jump to a pack" }));
    const filter = (value: string) => fireEvent.input(search, { target: { value } });
    const [pitchTypes, teams] = getMlbPitchAtlasCohorts(mlbPitchEntries());

    filter("team KC");
    expect(jumps.getAllByRole("link")).toHaveLength(1);
    expect(jumps.getByRole("link", { name: "MLB pitch atlas cards 1" })).toHaveAttribute("href", "#" + teams.id);
    filter("KC");
    expect(pitchTypes.entries.some(entry => entry.entity === "pitch_type:KC")).toBe(true);
    expect(jumps.getByRole("link", { name: "MLB pitch atlas cards 2" })).toHaveAttribute("href", "#mlb_pitch");

    filter("soccer intl band");
    expect(jumps.getByRole("link", { name: "Calibration 5" })).toHaveAttribute("href", "#calibration-probability-bands-soccer_intl");
    filter("band");
    expect(jumps.getByRole("link", { name: "Calibration 10" })).toHaveAttribute("href", "#calibration-probability-bands");
    filter("");
    expect(jumps.getAllByRole("link")).toHaveLength(7);
    expect(jumps.getByRole("link", { name: "Calibration 26" })).toHaveAttribute("href", "#calibration");
  });

  it("keeps analysis cards separate from table counts and restores all links and focus on clear", () => {
    render(<EntitiesIndexPage />);
    const search = screen.getByRole("searchbox", { name: "Filter entities by name" });
    const status = screen.getByRole("status");
    fireEvent.input(search, { target: { value: "Jokic" } });
    expect(status).toHaveTextContent("1 matching table row and 1 analysis card.");
    const jumps = within(screen.getByRole("navigation", { name: "Jump to a pack" }));
    expect(jumps.getByRole("link", { name: "NBA players 1" })).toHaveAttribute("href", "#nba_players");
    fireEvent.input(search, { target: { value: "sinker" } });
    expect(status).toHaveTextContent("0 matching table rows and 1 analysis card.");
    expect(screen.queryByRole("navigation", { name: "Jump to a pack" })).toBeNull();
    expect(screen.getByRole("region", { name: "Profiles with accompanying analysis" })).toBeVisible();
    fireEvent.input(search, { target: { value: "not-a-real-profile" } });
    expect(status).toHaveTextContent("No matching rows or analysis cards.");
    expect(screen.queryByRole("navigation", { name: "Jump to a pack" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
    expect(search).toHaveFocus();
    expect(search).toHaveValue("");
    expect(status).toBeEmptyDOMElement();
    const restored = within(screen.getByRole("navigation", { name: "Jump to a pack" }));
    expect(restored.getAllByRole("link")).toHaveLength(7);
    expect(restored.getByRole("link", { name: "NBA players 482" })).toHaveAttribute("href", "#nba_players");
  });

  it("stamps every pack section heading with a receipt that opens the pack manifest", () => {
    render(<EntitiesIndexPage />);
    const packs = [["NBA players", "atlas_nba_manifest.json", "2026-04-12"], ["MLB batters", "atlas_mlb_batters_manifest.json", "2025-09-28"], ["Tennis players", "atlas_tennis_manifest.json", "2026-07-19"], ["Calibration checkpoints", "atlas_calibration_manifest.json", "2026-09-16"]] as const;
    for (const [heading, manifest, asOf] of packs) {
      const row = screen.getByRole("heading", { name: heading }).parentElement as HTMLElement;
      expect(row).toHaveTextContent(`as of ${asOf}`);
      fireEvent.click(within(row).getByRole("button", { name: new RegExp(`Source as of ${asOf}`) }));
      expect(within(row).getByRole("link", { name: `webapp/public/data/showcase/${manifest}` })).toHaveAttribute("href", `/data/showcase/${manifest}`);
    }
  });

  it("labels the data-derived pitch atlas total without calling every card a pitch type", () => {
    render(<EntitiesIndexPage />);
    const count = mlbPitchEntries().length.toLocaleString();
    expect(screen.getByRole("link", { name: new RegExp(`MLB pitch atlas cards\\s*${count}`) })).toBeInTheDocument();
  });

  it("renders separate data-derived MLB pitch, team, and count-state sections", () => {
    render(<EntitiesIndexPage />);
    for (const cohort of getMlbPitchAtlasCohorts(mlbPitchEntries())) {
      const heading = screen.getByRole("heading", { name: cohort.title });
      const section = heading.closest("section");
      expect(section).not.toBeNull();
      expect(within(section as HTMLElement).getByText(new RegExp(`${cohort.entries.length.toLocaleString()} cards`))).toBeInTheDocument();
    }
  });

  it("keeps full-manifest routes for the two published KC cards after splitting cohorts", () => {
    render(<EntitiesIndexPage />);
    const [pitchTypes, teams] = getMlbPitchAtlasCohorts(mlbPitchEntries());
    const pitchSection = screen.getByRole("heading", { name: pitchTypes.title }).closest("section") as HTMLElement;
    const teamSection = screen.getByRole("heading", { name: teams.title }).closest("section") as HTMLElement;
    expect(within(pitchSection).getByRole("link", { name: "pitch type KC" }))
      .toHaveAttribute("href", "/analytics/players/mlb_pitch/kc");
    expect(within(teamSection).getByRole("link", { name: "team KC" }))
      .toHaveAttribute("href", "/analytics/players/mlb_pitch/team_kc");
  });

  it("separates calibration checkpoints and probability bands with data-derived counts", () => {
    render(<EntitiesIndexPage />);
    const entries = calibrationEntries();
    for (const [cardType, headingName] of [["time_checkpoint", "Calibration checkpoints"], ["prob_band", "Probability-band calibration"]] as const) {
      const heading = screen.getByRole("heading", { name: headingName });
      const section = heading.closest("section");
      const count = entries.filter((entry) => (entry as { card_type?: string }).card_type === cardType).length;
      expect(section).not.toBeNull();
      expect(within(section as HTMLElement).getByText(new RegExp(`${count.toLocaleString()} cards`))).toBeInTheDocument();
    }
  });

  it("renders all published probability-band measurements without checkpoint columns", () => {
    render(<EntitiesIndexPage />);
    const bandSection = screen.getByRole("heading", { name: "Probability-band calibration" }).closest("section") as HTMLElement;
    const checkpointSection = screen.getByRole("heading", { name: "Calibration checkpoints" }).closest("section") as HTMLElement;
    const entries = calibrationEntries().filter((entry) => (entry as { card_type?: string }).card_type === "prob_band");
    const bandRows = within(bandSection).getAllByRole("row").filter((row) =>
      within(row).queryByRole("link")?.getAttribute("href")?.includes("/analytics/players/calibration/"),
    );

    expect(bandRows).toHaveLength(entries.length);
    for (const label of ["Published observations", "Observed outcome mean, overall", "Calibration band reference", "Time buckets with data"]) {
      expect(within(bandSection).getAllByRole("columnheader", { name: label }).length).toBeGreaterThan(0);
      expect(within(checkpointSection).queryAllByRole("columnheader", { name: label }).length).toBe(label === "Published observations" ? 2 : 0);
    }
    for (const entry of entries) {
      const row = within(bandSection).getByRole("row", { name: new RegExp(entry.entity.replace(/_/g, " "), "i") });
      expect(within(row).queryByText("--")).not.toBeInTheDocument();
      expect(within(row).getByRole("link")).toHaveAttribute("href", expect.stringContaining("/analytics/players/calibration/"));
    }
    for (const [entity, value] of [["mlb band .2-.4", "0.3"], ["mlb band .4-.6", "0.5"]]) {
      const row = within(bandSection).getByRole("row", { name: new RegExp(entity.replace(/\./g, "\\."), "i") });
      expect(within(row).getByText(value)).toBeInTheDocument();
    }
  });
});

it("shows both clean-sheet rates in the soccer table and offers every group of notes at once", () => {
  render(<EntitiesIndexPage />);
  const soccer = within(screen.getByRole("heading", { name: "Soccer teams" }).closest("section") as HTMLElement);
  for (const name of ["Clean-sheet rate, prior 10 overall", "Clean-sheet rate, same season"]) expect(soccer.getByRole("columnheader", { name })).toBeInTheDocument();
  const row = within(soccer.getByRole("row", { name: /^Juventus/ })).getAllByRole("cell").map((cell) => cell.textContent);
  expect(row.slice(-2)).toEqual(["70.0%", "43.2%"]);
  expect(screen.getByRole("checkbox", { name: /Show all 65 at once/ })).not.toBeChecked();
});
