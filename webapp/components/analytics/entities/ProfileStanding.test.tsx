import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import EntityPage from "@/app/(analytics)/analytics/players/[pack]/[slug]/page";
import { neighbors, type GuideEntry } from "./packGuides";

const entry = (entity: string, v: number | null): { slug: string; entry: GuideEntry } => ({ slug: entity, entry: { entity, key_numbers: { v } } });

it("keeps five rows at either end, shares a rank on ties and skips missing values", () => {
  const rows = [entry("a", 5), entry("b", 4), entry("c", 4), entry("d", 3), entry("e", 2), entry("f", 1), entry("g", null)];
  expect(neighbors(rows, "v", "a").map((r) => r.slug)).toEqual(["a", "b", "c", "d", "e"]);
  expect(neighbors(rows, "v", "f").map((r) => [r.slug, r.rank])).toEqual([["b", 2], ["c", 2], ["d", 4], ["e", 5], ["f", 6]]);
  expect(neighbors(rows, "v", "g")).toEqual([]);
});

it("marks the profile on the chart and states its rank from the manifest", () => {
  const all = (JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/atlas_nba_manifest.json"), "utf8")) as { entries: GuideEntry[] }).entries;
  const rate = (e: GuideEntry) => e.key_numbers.career_pts_per36 as number;
  const curry = all.find((e) => e.entity === "Stephen Curry")!;
  render(<EntityPage params={{ pack: "nba_players", slug: "stephen_curry" }} />);
  const section = within(screen.getByRole("region", { name: "Where Stephen Curry sits in the table" }));
  expect(section.getByRole("img", { name: new RegExp(`Stephen Curry is at ${rate(curry).toFixed(1).replace(".", "\\.")}`) })).toBeInTheDocument();
  const row = section.getByRole("row", { name: /^Stephen Curry/ });
  expect(within(row).getAllByRole("cell").slice(1, 3).map((c) => c.textContent)).toEqual([String(1 + all.filter((e) => rate(e) > rate(curry)).length), rate(curry).toFixed(1)]);
  expect(section.getAllByRole("link")).toHaveLength(4);
  const box = section.getByRole("region", { name: /Profiles around Stephen Curry table/ });
  expect(box).toHaveAttribute("tabindex", "0");
  expect([...box.children].map((el) => el.tagName)).toEqual(["TABLE"]);
  expect(section.getByRole("table")).toHaveAccessibleDescription(/^The 5 profiles around Stephen Curry/);
  expect(section.getByRole("columnheader", { name: "Sample" })).toBeInTheDocument();
});

it("says a sample shared by every row once, under the table", () => {
  render(<EntityPage params={{ pack: "tennis", slug: "marin_cilic_atp" }} />);
  const section = within(screen.getByRole("region", { name: /sits in the table$/ }));
  expect(section.queryByRole("columnheader", { name: "Sample" })).toBeNull();
  expect(section.getAllByText(/match count not published/)).toHaveLength(1);
});

it("shows no standing where the measure is missing or the group has none, and explains the sample floor in words", () => {
  render(<EntityPage params={{ pack: "calibration", slug: "mlb_inning_1" }} />);
  expect(screen.queryByText(/sits in the table/)).toBeNull();
  expect(screen.getByRole("heading", { name: "What the card measures" }).parentElement).toHaveTextContent(/At least \d+ rows/);
});
