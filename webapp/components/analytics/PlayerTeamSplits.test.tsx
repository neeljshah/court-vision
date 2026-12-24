import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import EntityPage from "@/app/(analytics)/analytics/players/[pack]/[slug]/page";
import atlas from "@/public/data/showcase/atlas_nba_manifest.json";
import source from "@/public/data/showcase/ctx_lineup_proxy.json";
import joins from "@/public/data/showcase/entity_joins.json";
import { teamSplits, TeamWindow } from "./PlayerTeamSplits";

const huerter = atlas.entries.find(e => e.entity === "Kevin Huerter")!;
const chi = source.players.find(row => row.player_name === huerter.entity && row.team === "CHI")!;

it("recovers all 345 team records represented on 330 atlas profiles", () => {
  expect(source.players).toHaveLength(408);
  expect(new Set(source.players.map(r => r.player_id)).size).toBe(393);
  const groups = atlas.entries.map(entry => teamSplits(entry)).filter(rows => rows.length);
  expect(groups).toHaveLength(joins.coverage.nba_players.with_without);
  expect(groups).toHaveLength(330);
  expect(groups.filter(rows => rows.length === 2)).toHaveLength(15);
  expect(groups.flat()).toHaveLength(345);
  expect(groups.filter(rows => rows.length === 2 && rows[0].delta_win_rate * rows[1].delta_win_rate < 0)).toHaveLength(8);
});

it("shows Chicago alongside Detroit, with separate support, rounding and source", () => {
  render(<EntityPage params={{ pack: "nba_players", slug: "kevin_huerter" }} />);
  const card = screen.getByRole("article", { name: "Team win rates by appearance" });
  const chicago = within(card).getByRole("region", { name: "CHI win rates" });
  const detroit = within(card).getByRole("region", { name: "DET win rates" });
  expect(chicago).toHaveTextContent("52.27%44 games");
  expect(chicago).toHaveTextContent("20.00%5 games");
  expect(chicago).toHaveTextContent("+32.27 percentage points");
  expect(chicago).toHaveTextContent("38.04 percentage points");
  expect(detroit).toHaveTextContent("68.00%25 games");
  expect(detroit).toHaveTextContent("75.00%8 games");
  expect(detroit).toHaveTextContent("-7.00 percentage points");
  expect(card).toHaveTextContent("330 of 482");
  expect(card).toHaveTextContent("cannot isolate");
  fireEvent.click(within(card).getByRole("button", { name: /receipt: Team win rates/ }));
  expect(card).toHaveTextContent("CHI, DET");
  expect(within(card).getByRole("link", { name: /ctx_lineup_proxy.json/ })).toHaveAttribute(
    "href", expect.stringMatching(/\/data\/showcase\/ctx_lineup_proxy.json$/));
});

it("uses player and team IDs, accepts accented names and rejects conflicting or unsupported rows", () => {
  const profile = atlas.entries.find(e => e.entity === "Kristaps Porzingis")!;
  expect(teamSplits(profile).map(row => row.team)).toEqual(["ATL", "GSW"]);
  expect(teamSplits(undefined)).toEqual([]);
  expect(teamSplits(huerter, [chi, chi])).toEqual([]);
  for (const changes of [{ player_id: 111 }, { player_name: "Someone Else" }, { team_id: NaN },
    { team: "" }, { n_active: 14 }, { n_missed: 4 }, { n_missed: 5.5 }]) {
    expect(teamSplits(huerter, [{ ...chi, ...changes }])).toEqual([]);
  }
});

it("preserves the published difference, true zeroes, boundary cautions and missing intervals", () => {
  const row = (name: string) => source.players.find(r => r.player_name === name)!;
  const { container, rerender } = render(<TeamWindow row={row("Nikola Joki\u0107")} />);
  expect(container).toHaveTextContent("+1.45 percentage points");
  rerender(<TeamWindow row={row("Julian Strawther")} />);
  expect(container).toHaveTextContent("Difference 0.00 percentage points");
  rerender(<TeamWindow row={row("Naji Marshall")} />);
  expect(container).toHaveTextContent("0.00%5 games");
  expect(container).toHaveTextContent("too narrow");
  rerender(<TeamWindow row={{ ...chi, ci95_offset: [] }} />);
  expect(container).toHaveTextContent("+32.27 percentage points");
  expect(container).toHaveTextContent("half-width unavailable");
  rerender(<TeamWindow row={{ ...chi, win_rate_missed: NaN }} />);
  expect(container).toHaveTextContent("Unavailable");
  expect(container).toHaveTextContent("Difference Unavailable");
  expect(container).not.toHaveTextContent("NaN");
});
