import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import grid from "@/public/data/showcase/nba_matchup_grid.json";
import atlas from "@/public/data/showcase/atlas_nba_teams_manifest.json";
import raw from "@/public/data/showcase/ctx_lineup_proxy.json";
import elo from "@/public/data/showcase/cf_star_removal.json";
import EntityPage from "@/app/(analytics)/analytics/players/[pack]/[slug]/page";
import { TeamMatchups, TeamPlayerComparisons } from "./TeamFindings";

const gridPath = "scripts/platformkit/analytics_showcase/out/nba_matchup_grid.json";
const indexPath = "scripts/platformkit/analytics_showcase/out/novel_load_bearing_index.json";
const matchups = () => screen.getByRole("article", { name: "Combined scoring by opponent" });
const index = () => screen.getByRole("article", { name: "Load-Bearing Index" });

it("shows both Knicks highs with separate meeting counts and links on the team page", () => {
  render(<EntityPage params={{ pack: "nba_teams", slug: "nyk" }} />);
  const card = within(matchups());
  const high = card.getByRole("region", { name: "Highest average" });
  expect(high).toHaveTextContent("237.00");
  expect(high).toHaveTextContent("Tied at the published precision");
  for (const [team, name, games] of [["den", "Denver Nuggets", 6], ["ind", "Indiana Pacers", 10]]) {
    const link = within(high).getByRole("link", { name: `Compare with ${name}` });
    expect(link).toHaveAttribute("href", `/analytics/compare?pack=nba_teams&a=nyk&b=${team}`);
    expect(link.parentElement).toHaveTextContent(`${games} meetings`);
  }
  expect(matchups()).toHaveTextContent("2023-24, 2024-25, 2025-26");
  expect(matchups()).toHaveTextContent("Dates for individual pairs are unpublished");
  expect(matchups()).toHaveTextContent("do not predict future scores");
  expect(card.getByRole("link", { name: "Explore scoring ranges" })).toHaveAttribute("href", "/analytics/research/nba-opponent-total-range");
  fireEvent.click(card.getByRole("button", { name: /Matchup grid/ }));
  expect(matchups()).toHaveTextContent("n=29 / opponents");
  expect(matchups()).toHaveTextContent("Source as of 2026-04-12");
  expect(card.getByRole("link", { name: /nba_matchup_grid.json/ })).toHaveAttribute("href", "/data/showcase/nba_matchup_grid.json");
  expect(screen.getByText("ORtg estimate withheld", { selector: "div" })).toBeVisible();
});

it("includes all tied opponents and just their own meetings across every team", () => {
  const tied: string[] = [];
  let total = 0;
  for (const { entity } of atlas.entries) {
    const { container, unmount } = render(<TeamMatchups team={entity} source={gridPath} />);
    const rows = grid.pairings.filter(r => r.row === entity);
    const sections = container.querySelectorAll("section");
    expect(sections).toHaveLength(2);
    [Math.max, Math.min].forEach((extreme, i) => {
      const score = extreme(...rows.map(r => r.mean_total));
      const expected = rows.filter(r => r.mean_total === score);
      const links = sections[i].querySelectorAll("a");
      expect(links).toHaveLength(expected.length);
      expect(sections[i]).toHaveTextContent(score.toFixed(2));
      if (expected.length > 1) tied.push(entity);
      expected.forEach((r, j) => {
        expect(links[j].getAttribute("href")).toBe(`/analytics/compare?pack=nba_teams&a=${entity.toLowerCase()}&b=${r.col.toLowerCase()}`);
        expect(links[j].parentElement).toHaveTextContent(`${r.n_meetings} meetings`);
        total++;
      });
    });
    unmount();
  }
  expect(total).toBe(63);
  expect(tied.sort()).toEqual(["DEN", "NYK", "UTA"]);
});

it("keeps the model and signed win-rate selection in their own periods", () => {
  render(<EntityPage params={{ pack: "nba_teams", slug: "lac" }} />);
  const card = within(index());
  const model = card.getByRole("region", { name: "Elo model" });
  expect(model).toHaveTextContent("Ivica Zubac");
  expect(model).toHaveTextContent("2024-25");
  expect(model).toHaveTextContent("+40.51 percentage points");
  expect(model).toHaveTextContent("+11.965");
  expect(model).not.toHaveTextContent(/Lopez|2025-26/);
  const observed = card.getByRole("region", { name: "Observed team results" });
  expect(observed).toHaveTextContent("2025-26 regular season (through 2026-04-12)");
  expect(observed).toHaveTextContent("Brook Lopez");
  expect(observed).toHaveTextContent("+40.38 percentage points");
  expect(observed).toHaveTextContent("75 games played and 7 missed");
  expect(observed).toHaveTextContent("A negative difference can be larger in magnitude");
  expect(observed).not.toHaveTextContent(/Ivica|2024-25/);
  fireEvent.click(card.getByRole("button", { name: /Load-Bearing Index/ }));
  expect(card.getByRole("link", { name: /novel_load_bearing_index.json/ })).toHaveAttribute("href", "/data/showcase/novel_load_bearing_index.json");
});

it("matches each selection to the source model and the highest signed observed rate difference", () => {
  const same: string[] = [];
  for (const { entity } of atlas.entries) {
    const { container, unmount } = render(<TeamPlayerComparisons team={entity} source={indexPath} />);
    const a = elo.teams.find(r => r.team_abbr === entity)!;
    const b = raw.players.filter(r => r.team === entity).sort((x, y) => y.delta_win_rate - x.delta_win_rate)[0];
    const [model, observed] = container.querySelectorAll("section");
    expect(model).toHaveTextContent(a.player_name);
    expect(model).toHaveTextContent(`${(a.delta_winprob * 100).toFixed(2)} percentage points`);
    expect(observed).toHaveTextContent(b.player_name);
    expect(observed).toHaveTextContent(`${(b.delta_win_rate * 100).toFixed(2)} percentage points`);
    expect(observed).toHaveTextContent(`${b.n_active} games played and ${b.n_missed} missed`);
    if (container.textContent?.includes("selected the same player")) same.push(entity);
    unmount();
  }
  expect(same).toEqual(["IND"]);
});

it("does not display a different team's finding when the team or source is unavailable", () => {
  for (const team of [undefined, "XXX", "DEN"]) {
    const { unmount } = render(<>
      <TeamMatchups team={team} source={team === "DEN" ? indexPath : gridPath} />
      <TeamPlayerComparisons team={team} source={team === "DEN" ? gridPath : indexPath} />
    </>);
    expect(matchups()).toHaveTextContent("unavailable");
    expect(index()).toHaveTextContent("unavailable");
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
  }
});

it("draws all 29 opponents of every team, highest average first, ten in the open", () => {
  let drawn = 0;
  for (const { entity } of atlas.entries) {
    const { container, unmount } = render(<TeamMatchups team={entity} source={gridPath} />);
    const totals = grid.pairings.filter(r => r.row === entity).map(r => r.mean_total).sort((a, b) => b - a);
    const figure = container.querySelector("figure")!;
    const rows = [...figure.querySelectorAll("ol li")];
    expect(rows.map(row => row.querySelector("strong")!.textContent)).toEqual(totals.map(total => total.toFixed(2)));
    expect(figure.querySelectorAll("details li")).toHaveLength(19);
    expect(figure.querySelector("h3")).toHaveTextContent(`from ${totals[28].toFixed(2)} to ${totals[0].toFixed(2)} across 29 opponents`);
    expect(container.querySelectorAll(".team-plot-table tbody tr")).toHaveLength(29);
    drawn += rows.length;
    unmount();
  }
  expect(drawn).toBe(870);
});

it("reads Atlanta's ends from the grid and says where the axis starts", () => {
  const { container } = render(<TeamMatchups team="ATL" source={gridPath} />);
  const rows = container.querySelectorAll("figure ol li");
  expect(rows[0]).toHaveTextContent("Indiana Pacers10 meetings255.70");
  expect(rows[28]).toHaveTextContent("Houston Rockets6 meetings221.50");
  expect(container.querySelector("figure")).toHaveTextContent("the axis starts at 180, not at zero");
  expect(container.querySelector("figcaption")).toHaveTextContent("5 to 12 meetings a pair, home and away together, no adjustment for rosters");
});
