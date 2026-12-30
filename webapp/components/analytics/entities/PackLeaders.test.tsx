import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PackLeaders } from "./PackLeaders";
import { leaders, type GuideEntry } from "./packGuides";

const profiles = (file: string) => (JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase", file), "utf8")) as { entries: Array<GuideEntry & { card_path: string }> }).entries
  .map((entry) => ({ slug: entry.card_path.split("/").pop()!.replace(".png", ""), entry }));

it("counts who shares the last place shown", () => {
  const rows = [3, 2, 2, 2, null].map((v, i) => ({ slug: `p${i}`, entry: { entity: `p${i}`, key_numbers: { v } } }));
  const top = leaders(rows, "v", 2);
  expect([top.rows.map((r) => [r.slug, r.rank]), top.ranked, top.tied]).toEqual([[["p0", 1], ["p1", 2]], 4, 2]);
});

it("lists the five highest per measure with a value and a sample", () => {
  const all = profiles("atlas_nba_manifest.json");
  render(<PackLeaders pack="nba_players" profiles={all} nameFor={(e) => e.entity} />);
  const value = (e: GuideEntry) => e.key_numbers.career_ast_per36 as number;
  const best = [...all].sort((a, b) => value(b.entry) - value(a.entry))[0];
  const list = within(screen.getByRole("region", { name: /Assists/i }));
  expect(list.getAllByRole("listitem")).toHaveLength(5);
  expect(list.getAllByRole("listitem")[0]).toHaveTextContent(best.entry.entity);
  expect(list.getAllByRole("listitem")[0]).toHaveTextContent(String(value(best.entry)));
  expect(list.getAllByRole("listitem")[0]).toHaveTextContent(/\d+ games, [\d,]+ minutes/);
});

it("prints every value on every group", () => {
  for (const [pack, file] of [["nba_teams", "nba_teams"], ["mlb_batters", "mlb_batters"], ["soccer", "soccer"], ["tennis", "tennis"]]) {
    const { container, unmount } = render(<PackLeaders pack={pack} profiles={profiles(`atlas_${file}_manifest.json`)} nameFor={(e) => e.entity} />);
    expect(container.querySelectorAll("li")).toHaveLength(15);
    if (process.env.SHOW) console.log(container.textContent);
    expect(container.textContent).not.toMatch(/Not reported|NaN|undefined/);
    unmount();
  }
});
