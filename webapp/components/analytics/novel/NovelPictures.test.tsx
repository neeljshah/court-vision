import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import foresight from "@/public/data/showcase/novel_market_foresight_premium.json";
import stability from "@/public/data/showcase/calibration_stability.json";
import line from "@/public/data/showcase/novel_line_half_life.json";
import rest from "@/public/data/showcase/novel_rest_asymmetry.json";
import starter from "@/public/data/showcase/novel_starter_rest_absorption.json";
import { NovelPictures, seasonError, type NovelPictureData } from "./NovelPictures";

it("draws each artifact's own rows and keeps the weak results in the titles", () => {
  render(<NovelPictures data={{ foresight, line, rest, starter, games: stability.sports } as unknown as NovelPictureData} />);
  const nba = screen.getByRole("figure", { name: /NBA home teams won 64\.1%.*49\.4%/ });
  expect(within(nba).getAllByRole("listitem")).toHaveLength(rest.panels.rest_differential.cells.length);
  expect(screen.getByRole("figure", { name: /0 of 3 groups differ clearly/ })).toHaveTextContent("52,078 team starts");
  expect(screen.getByRole("figure", { name: /^MLB: the market price was closer than my model at 10 of 10/ })).toHaveTextContent("market 3.3%, model -1.5%");
  expect(screen.getByRole("figure", { name: /^International soccer: .* at 19 of 19/ })).toBeInTheDocument();
  expect(screen.getByRole("figure", { name: /^International soccer: / })).toHaveTextContent("27 games, 19 points in the game. My model was worse than the scoreboard-only forecast at 19 of them. The market price was worse than it at 9 (minutes 50,");
  const prices = screen.getByRole("figure", { name: /^One hour before the start, 26\.\d% of price movement was still to come in international soccer and 11\.0% in tennis$/ });
  for (const item of line.results) expect(prices).toHaveTextContent(`${item.observation_window.days} days from ${item.observation_window.start}`);
  expect(prices).toHaveTextContent("only 160 price series");
  expect(nba).toHaveTextContent("seasons 2022-23 to 2025-26");
  const pitchers = screen.getByRole("figure", { name: /0 of 3 groups differ clearly/ });
  expect(pitchers).toHaveTextContent("seasons 2010 to 2021");
  expect(pitchers).toHaveTextContent("The group with 3 or fewer days is undecided: -2.7 points (-7.2 points to +1.6 points) on 509 starts");
  expect(document.body.textContent).not.toMatch(/NaN|undefined|null,/);
});

it("has season differences that chance alone could produce, as the caption says", () => {
  const seasons = rest.panels.season_stability.map((item) => ({ d: item.home_more_minus_away_more, w: 1 / seasonError(item as never)! ** 2 }));
  const mean = seasons.reduce((sum, { d, w }) => sum + d * w, 0) / seasons.reduce((sum, { w }) => sum + w, 0);
  const q = seasons.reduce((sum, { d, w }) => sum + w * (d - mean) ** 2, 0);
  expect(seasons).toHaveLength(4);
  expect(q).toBeLessThan(7.81); // 95% point of chi-squared with 3 degrees of freedom
});
