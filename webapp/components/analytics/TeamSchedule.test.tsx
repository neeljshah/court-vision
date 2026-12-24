import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import EntityPage from "@/app/(analytics)/analytics/players/[pack]/[slug]/page";
import density from "@/public/data/showcase/schedule_density.json";
import atlas from "@/public/data/showcase/atlas_nba_teams_manifest.json";
import { TeamSchedule } from "./TeamSchedule";

const historicalSource = "scripts/platformkit/analytics_showcase/out/novel_schedule_fatigue_tax.json";
const panel = () => screen.getByRole("article", { name: "Schedule density by season" });

it("puts all recorded counts and source shares next to each team's own denominators", () => {
  let checked = 0;
  for (const { entity, key_numbers } of atlas.entries) {
    const source = density.per_team_season_frequencies.filter(row => row.team === entity).reverse();
    const { container, unmount } = render(<TeamSchedule team={entity} historicalSource={historicalSource} />);
    const rows = container.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(3);
    expect(source.reduce((sum, row) => sum + row.games, 0)).toBe(key_numbers.games_total);
    rows.forEach((row, i) => {
      const r = source[i];
      expect(row.querySelector("th")).toHaveTextContent(r.season);
      expect(row.querySelector("th")).toHaveTextContent(`${r.games} games`);
      expect([...row.querySelectorAll("td strong")].map(cell => cell.textContent)).toEqual(
        [r.b2b_games, r.games_3in4, r.games_4in6].map(String));
      expect([...row.querySelectorAll("td span")].map(cell => cell.textContent)).toEqual(
        [r.b2b_freq, r.freq_3in4, r.freq_4in6].map(share => (share * 100).toFixed(1) + "%"));
      checked++;
    });
    expect(container.querySelector("a")).toHaveAttribute("href",
      `/analytics/research/nba-schedule-compression-profile?view=table&q=${entity}`);
    unmount();
  }
  expect(checked).toBe(90);
});

it("keeps the historical review and source separate from Denver's schedule table", () => {
  render(<EntityPage params={{ pack: "nba_teams", slug: "den" }} />);
  const card = within(panel());
  const season = card.getByRole("rowheader", { name: /2025-26/ }).parentElement!;
  expect(season).toHaveTextContent("78 games");
  expect(season).toHaveTextContent("21.8%");
  expect(panel()).toHaveTextContent("A game can count in several columns");
  expect(panel()).toHaveTextContent("Missing games can change which stretches qualify");
  expect(panel()).toHaveTextContent("no cutoff date");
  expect(panel()).not.toHaveTextContent(/2026-04-12|-0.3771|pts\/100 ORtg/);
  expect(card.getByRole("note")).toHaveTextContent("scoring margin");
  expect(card.getByRole("link", { name: "Read the full finding" })).toHaveAttribute("href", "/analytics/papers/rest-load-and-outcomes-nba");
  const current = card.getByRole("button", { name: /receipt: Schedule density/ });
  fireEvent.click(current);
  expect(panel()).toHaveTextContent("n=3 / team-seasons");
  expect(panel()).toHaveTextContent("Observation window 2023-24, 2024-25, 2025-26");
  expect(card.getByRole("link", { name: /schedule_density.json/ })).toHaveAttribute("href", "/data/showcase/schedule_density.json");
  fireEvent.click(current);
  fireEvent.click(card.getByRole("button", { name: /receipt: historical source/ }));
  expect(card.getByRole("link", { name: /novel_schedule_fatigue_tax.json/ })).toHaveAttribute("href", "/data/showcase/novel_schedule_fatigue_tax.json");
  expect(panel()).not.toHaveTextContent("-0.3771");
});

it("never substitutes another schedule or an unverified rate for a missing team", () => {
  render(<TeamSchedule team="XXX" historicalSource={historicalSource} />);
  expect(panel()).toHaveTextContent("No verified schedule counts");
  expect(panel()).toHaveTextContent("ORtg estimate withheld");
  expect(within(panel()).queryByRole("table")).toBeNull();
  expect(within(panel()).getByRole("link", { name: "Read analysis" })).toHaveAttribute(
    "href", "/analytics/research/nba-schedule-compression-profile?view=table");
});
