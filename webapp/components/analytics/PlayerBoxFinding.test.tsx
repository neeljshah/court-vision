import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import atlas from "@/public/data/showcase/atlas_nba_manifest.json";
import joins from "@/public/data/showcase/entity_joins.json";
import form from "@/public/data/showcase/nba_form_curves.json";
import box from "@/public/data/showcase/box_value_index.json";
import EntityPage from "@/app/(analytics)/analytics/players/[pack]/[slug]/page";
import { PlayerBoxFinding } from "./PlayerBoxFinding";

const players = joins.packs.nba_players.entities;
const profile = atlas.entries.find(entry => entry.entity === "Victor Wembanyama")!;
const formPanel = "Change in 10-game form";
const boxPanel = "Box Value Index";

it("keeps the two window ends and the separately rounded change for every linked mover", () => {
  const rows = [...form.top_movers_risers, ...form.top_movers_fallers];
  let checked = 0;
  for (const entry of atlas.entries) {
    const slug = entry.card_path.split("/").pop()!.replace(".png", "");
    const item = players[slug as keyof typeof players]?.items.find(i => i.key === "form_curve_badge");
    if (!item) continue;
    const row = rows.find(r => r.player_name === entry.entity)!;
    const { unmount } = render(<PlayerBoxFinding profile={entry} item={item} count={null} />);
    const card = screen.getByRole("article", { name: formPanel });
    expect([...card.querySelectorAll("time")].map(t => t.dateTime)).toEqual([row.first_date, row.last_date]);
    expect(within(card).getAllByRole("definition").map(d => d.textContent)).toEqual(
      [row.first_form.toFixed(3), row.last_form.toFixed(3)]);
    expect(card).toHaveTextContent(`Published form change ${item.value.slice(6)}`);
    expect(card).toHaveTextContent(`${row.n_qual_games} qualifying games`);
    unmount();
    checked++;
  }
  expect(checked).toBe(26);
});

it("keeps an early last window separate from the atlas date and links the published receipt", () => {
  render(<EntityPage params={{ pack: "nba_players", slug: "richaun_holmes" }} />);
  const card = screen.getByRole("article", { name: formPanel });
  for (const text of ["+9.591", "15.136", "24.727", "Position 8 of 15", "562 eligible player IDs",
    "50 qualifying games", "993.3 minutes", "Windows can overlap", "120 minutes", "8 minutes"]) {
    expect(card).toHaveTextContent(text);
  }
  expect(card).not.toHaveTextContent(/2026-04-12|delta=|n_qual_games/);
  fireEvent.click(within(card).getByRole("button", { name: /Published form change/ }));
  expect(card).toHaveTextContent("ends 2024-01-31 and 2025-03-31");
  expect(card).toHaveTextContent("n=50 / qualifying games");
  expect(within(card).getByRole("link", { name: /nba_form_curves.json/ })).toHaveAttribute(
    "href", expect.stringMatching(/\/data\/showcase\/nba_form_curves.json$/));
});

it("shows the source count and positive-minute profile games separately, even when minutes alone differ", () => {
  let checked = 0;
  const different: string[] = [];
  for (const entry of atlas.entries) {
    const slug = entry.card_path.split("/").pop()!.replace(".png", "");
    const item = players[slug as keyof typeof players]?.items.find(i => i.key === "box_value_badge");
    if (!item) continue;
    const row = box.top_30.find(r => r.player_name === entry.entity)!;
    const { unmount } = render(<PlayerBoxFinding profile={entry} item={item} count={null} />);
    const card = screen.getByRole("article", { name: boxPanel });
    expect(card).toHaveTextContent(`Entry ${row.rank} of 501 with at least 750 minutes`);
    expect(card).toHaveTextContent(`Index per 36 minutes ${row.box_value_index_per36.toFixed(3)}`);
    expect(card).toHaveTextContent(`Index / ${row.games} game records`);
    expect(card).toHaveTextContent(`Profile / ${entry.key_numbers.career_games} games`);
    if (card.textContent?.includes("The counts differ")) different.push(slug);
    if (slug === "robert_williams_iii") expect(card).toHaveTextContent(/1,347.5 minutes.*1,347.6 minutes/);
    unmount();
    checked++;
  }
  expect(checked).toBe(26);
  expect(different.sort()).toEqual(["jonas_valanciunas", "jusuf_nurkic", "luka_doncic", "nikola_jokic"]);
});

it("preserves the exact-name row and sample without combining Jokic entries or borrowing the profile date", () => {
  render(<EntityPage params={{ pack: "nba_players", slug: "nikola_jokic" }} />);
  const card = screen.getByRole("article", { name: boxPanel });
  expect(card).toHaveTextContent("Entry 2 of 501");
  expect(card).toHaveTextContent("142 game records, 4,985.0 minutes");
  expect(card).toHaveTextContent("210 games, 7,429.0 minutes");
  expect(card).not.toHaveTextContent(/2026-04-12|box_value_index_per36/);
  fireEvent.click(within(card).getByRole("button", { name: /Index per 36 minutes/ }));
  expect(card).toHaveTextContent("n=142 / index game records");
  expect(within(card).getByRole("link", { name: /box_value_index.json/ })).toHaveAttribute(
    "href", expect.stringMatching(/\/data\/showcase\/box_value_index.json$/));
});

it("does not reuse a badge across names, sources, positions, values or counts", () => {
  for (const item of players.victor_wembanyama.items.filter(i => i.key.endsWith("_badge"))) {
    for (const changes of [
      { profile: undefined }, { profile: { ...profile, entity: "Victor W." } },
      { item: { ...item, label: item.label + "0" } }, { item: { ...item, detail: "games=1" } },
      { item: { ...item, value: "0" } }, { item: { ...item, source_artifact: "out/other.json" } },
    ]) {
      const { unmount } = render(<PlayerBoxFinding {...{ profile, item, ...changes }} count={null} />);
      expect(screen.getByRole("article")).toHaveTextContent("could not be verified");
      expect(screen.queryByRole("button")).toBeNull();
      unmount();
    }
  }
});

it("keeps missing atlas support unavailable", () => {
  const item = players.victor_wembanyama.items.find(i => i.key === "box_value_badge")!;
  render(<PlayerBoxFinding profile={{ ...profile, key_numbers: {} }} item={item} count={null} />);
  expect(screen.getByRole("article")).toHaveTextContent("Profile / game count unavailable, minutes unavailable");
  expect(screen.getByRole("article")).not.toHaveTextContent("The counts differ");
});
