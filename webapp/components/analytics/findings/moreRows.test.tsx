// The charts added beside the finding tables: every row, title and sample comes from the published file.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ShrinkagePage from "@/app/(analytics)/analytics/findings/shrinkage/page";
import Q4ShiftPage from "@/app/(analytics)/analytics/findings/q4-shift/page";
import RimDeterrencePage from "@/app/(analytics)/analytics/findings/rim-deterrence/page";
import SoccerHomeAdvantagePage from "@/app/(analytics)/analytics/findings/soccer-home-advantage/page";
import BookmakerAccuracyPage, { metadata as bookmakerMetadata } from "@/app/(analytics)/analytics/findings/bookmaker-accuracy/page";
import { BeforeAfterRows, freeTicks } from "./BeforeAfterRows";

const read = (id: string) => JSON.parse(readFileSync(join(process.cwd(), "public", "data", "showcase", `${id}.json`), "utf8"));
const figure = (container: HTMLElement, id: string) => container.querySelector<HTMLElement>(`figure[aria-labelledby="${id}"]`)!;
const rows = (el: HTMLElement) => el.querySelectorAll("ol > li").length;

describe("BeforeAfterRows", () => {
  it("covers the values with round steps and says when the axis does not start at zero", () => {
    expect(freeTicks([25.2, 31.4])).toEqual([24, 26, 28, 30, 32]);
    expect(freeTicks([1.7, 10.2])[0]).toBe(0);
    const row = { id: "a", label: "A", sub: "n", from: 30, to: 26, change: -4 };
    const { container } = render(<BeforeAfterRows id="t" title="T" axis="x" names={["before", "after"]} rows={[row]} format={(v) => `${v}%`} formatChange={(v) => `${v} points`} caption="C." source="rim_deterrence.json" />);
    expect(container).toHaveTextContent("30% to 26% (-4 points)");
    expect(container).toHaveTextContent("not at zero");
    expect(render(<BeforeAfterRows id="u" title="T" axis="x" names={["b", "a"]} rows={[]} format={String} caption="" source="" />).container).toBeEmptyDOMElement();
  });
});

describe("charts beside the finding tables", () => {
  it("draws the umpires and the batters that the top chart leaves out", () => {
    const { container } = render(<ShrinkagePage />);
    for (const [key, mean, n] of [["umpire_ooz", 0.2813, 102], ["platoon_vs_lhp", 0.3238, 394]] as const) {
      const group = read("mlb_shrinkage").groups.find((g: { key: string }) => g.key === key);
      expect([group.pooled_mean, group.n_entities, group.biggest_regressors.length]).toEqual([mean, n, 12]);
      const el = figure(container, `movers-${key}`);
      expect(rows(el)).toBe(12);
      expect(el).toHaveTextContent(`All 12`); // each shrunk rate is nearer to the average than the raw one
      expect(el).toHaveTextContent(`of ${n} rows`);
      expect(el).toHaveTextContent(`${(100 * mean).toFixed(1)}%`);
      expect(el).toHaveTextContent("not a ranking");
    }
    expect(container.querySelector("#movers-catcher_ooz")).toBeNull();
  });

  it("draws the five largest rebound and assist rises", () => {
    const data = read("nba_q4_shift");
    expect(data.n_qualified).toBe(409);
    const { container } = render(<Q4ShiftPage />);
    for (const key of ["reb", "ast"] as const) {
      const list = data[`${key}_shift`].top_risers;
      expect(list).toHaveLength(15);
      expect(data[`${key}_shift`].top_fallers).toBeUndefined(); // the page says that the file lists no falls
      const el = figure(container, `rises-${key}`);
      expect(rows(el)).toBe(5);
      expect(el).toHaveTextContent(`between ${list[4].shift.toFixed(2)} and ${list[0].shift.toFixed(2)}`);
      expect(el).toHaveTextContent(`${list[0][`q13_${key}_per36`].toFixed(2)} to ${list[0][`q4_${key}_per36`].toFixed(2)}`);
      expect(el).toHaveTextContent("from 409 who qualified");
      expect(el).toHaveTextContent("by chance");
    }
  });

  it("draws the earlier rim season and counts the names on both lists", () => {
    const [newest, earlier] = read("rim_deterrence").seasons;
    expect([earlier.season, earlier.n_qualified, earlier.leaders.length]).toEqual(["2024-25", 387, 15]);
    const names = new Set(newest.leaders.map((r: { player_name: string }) => r.player_name));
    const again = earlier.leaders.filter((r: { player_name: string }) => names.has(r.player_name)).length;
    const { container } = render(<RimDeterrencePage />);
    const el = figure(container, "rim-2024-25");
    expect(rows(el)).toBe(15);
    expect(el).toHaveTextContent(`${again} of the 15 players on the 2024-25 list`);
    expect(el).toHaveTextContent("Teammates and opponents are not held constant");
    expect(container.querySelector("#rim-2025-26")).toBeNull();
  });

  it("draws home against neutral ground by type of match", () => {
    const types = read("soccer_home_advantage").by_tournament_type as { bucket: string; true_home_goal_diff: number; neutral_goal_diff: number; effect_goal_diff: number }[];
    expect(types.map((t) => [t.true_home_goal_diff, t.neutral_goal_diff])).toEqual([[0.5648, 0.1779], [0.7592, 0.1358], [0.7553, 0.3694]]);
    const widest = [...types].sort((a, b) => b.effect_goal_diff - a.effect_goal_diff)[0];
    const { container } = render(<SoccerHomeAdvantagePage />);
    const el = container.querySelector<HTMLElement>('[data-chart="match-types"]')!;
    expect(el.querySelectorAll("li")).toHaveLength(3);
    expect(el).toHaveTextContent(`furthest apart in ${widest.bucket.toLowerCase()}: ${widest.effect_goal_diff.toFixed(2)} goals`);
    expect(el).toHaveTextContent("Neutral matches are not a random sample");
    expect(container).toHaveTextContent("(0.6743 to 0.6745)"); // now read from by_era
    expect(container).toHaveTextContent("0.4556 to 0.1760");
  });

  it("calls a Brier score a score, not accuracy, and reads the gaps from the file", () => {
    const { container } = render(<BookmakerAccuracyPage />);
    expect(container.querySelector("h1")).toHaveTextContent("How close were the market sources' scores?");
    expect(container).toHaveTextContent("0.1975 against 0.1980 for Bet365");
    expect(container).toHaveTextContent("within 0.0001 of each other");
    expect(container).toHaveTextContent("at most 0.0005 apart");
    expect(bookmakerMetadata.title).toBe(container.querySelector("h1")!.textContent);
    expect(container).toHaveTextContent("a low Brier score is not the same as price leadership");
    expect(container).not.toHaveTextContent("accuracy is not the same as");
    const paper = JSON.parse(readFileSync(join(process.cwd(), "public", "data", "papers", "how-accurate-is-the-reference-forecast.json"), "utf8"));
    expect(`${paper.title} ${paper.subtitle}`).not.toMatch(/accura/i);
  });
});
