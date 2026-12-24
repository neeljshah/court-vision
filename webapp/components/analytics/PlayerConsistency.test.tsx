import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import atlas from "@/public/data/showcase/atlas_nba_manifest.json";
import source from "@/public/data/showcase/nba_consistency_profiles.json";
import joins from "@/public/data/showcase/entity_joins.json";
import EntityPage from "@/app/(analytics)/analytics/players/[pack]/[slug]/page";
import { PlayerConsistency } from "./PlayerConsistency";

const players = joins.packs.nba_players.entities;
const item = players.kevin_durant.items.find(i => i.key === "consistency_badge")!;
const profile = atlas.entries.find(e => e.entity === "Kevin Durant")!;
const panel = () => screen.getByRole("article", { name: "Game-to-game variability" });

it("renders every published badge with its source components, list position and sample", () => {
  const rows = [...source.most_consistent_top15, ...source.least_consistent_top15];
  let checked = 0;
  for (const entry of atlas.entries) {
    const slug = entry.card_path.split("/").pop()!.replace(".png", "");
    const badge = players[slug as keyof typeof players]?.items.find(i => i.key === "consistency_badge");
    if (!badge) continue;
    const row = rows.find(r => r.player_id === entry.key_numbers.player_id)!;
    const { unmount } = render(<PlayerConsistency profile={entry} item={badge} count={null} />);
    expect(panel()).toHaveTextContent(`Composite CV ${row.composite_cv_shrunk.toFixed(4)}`);
    expect(panel()).toHaveTextContent(`${row.games} qualifying games`);
    expect(panel()).toHaveTextContent(`${(row.shrink_weight * 100).toFixed(1)}%`);
    expect(within(panel()).getAllByRole("definition").map(n => n.textContent)).toEqual(
      [row.pts_cv_shrunk, row.reb_cv_shrunk, row.ast_cv_shrunk].map(n => n.toFixed(4)));
    const low = source.most_consistent_top15.includes(row);
    const list = low ? source.most_consistent_top15 : source.least_consistent_top15;
    expect(panel()).toHaveTextContent(`${low ? "Lowest" : "Highest"} variability list, position ${list.indexOf(row) + 1}`);
    expect(panel()).not.toHaveTextContent(/raw game-to-game|composite_cv_shrunk/);
    unmount();
    checked++;
  }
  expect(checked).toBe(24);
});

it("explains the blend and links the dated source and sample on the actual player page", () => {
  render(<EntityPage params={{ pack: "nba_players", slug: "kevin_durant" }} />);
  const card = panel();
  for (const text of ["0.4111", "215 qualifying games", "91.5%", "15 games with 10 or more minutes",
    "579 eligible players", "24 of 482", "2023-24, 2024-25, 2025-26", "average CV among qualifying players",
    "Small averages", "do not measure skill", "no adjustment for opponent, rest, role or venue"]) {
    expect(card).toHaveTextContent(text);
  }
  fireEvent.click(within(card).getByRole("button", { name: /Composite CV/ }));
  expect(card).toHaveTextContent("2026-04-12");
  expect(card).toHaveTextContent("n=215 / qualifying games");
  expect(within(card).getByRole("link", { name: /nba_consistency_profiles.json/ })).toHaveAttribute(
    "href", expect.stringMatching(/\/data\/showcase\/nba_consistency_profiles.json$/));
});

it("does not transfer a badge across IDs, names, dates, sources, samples or values", () => {
  for (const props of [
    { profile: undefined }, { profile: { ...profile, key_numbers: { player_id: 1 } } },
    { profile: { ...profile, entity: "Another player" } }, { profile: { ...profile, as_of: "2025-01-01" } },
    { item: { ...item, source_artifact: "out/other.json" } },
    { item: { ...item, detail: "games=216" } }, { item: { ...item, value: "composite_cv_shrunk=0" } },
  ]) {
    const { unmount } = render(<PlayerConsistency {...{ item, profile, ...props }} count={null} />);
    expect(panel()).toHaveTextContent("could not be verified");
    expect(panel()).not.toHaveTextContent(/0.4111|0.2719|91.5%/);
    expect(within(panel()).queryByRole("button")).toBeNull();
    unmount();
  }
});
