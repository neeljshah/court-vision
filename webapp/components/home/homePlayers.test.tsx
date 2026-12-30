// The home page's drawn parts: the gap chart's geometry and the player sample, both against their files.
import { render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { headlineFigures } from "@/lib/canonicalFigures.server";
import { gapScale } from "./GapChart";
import { HomePlayers } from "./HomePlayers";
import { SoccerFault } from "./SoccerFault";
import { HomeResultLines, HomeVerdictRows } from "./HomeVerdictRows";
import { SAMPLE_CSV, matchTitle, parseTrails } from "./sampleTrails.server";

describe("home drawings", () => {
  it("gap chart: one scale that holds zero, and an interval that crosses it only for NBA", () => {
    const rows = headlineFigures();
    const s = gapScale(rows);
    for (const f of rows) {
      expect(s.at(f.ci95![0])).toBeGreaterThan(0);
      expect(s.at(f.ci95![1])).toBeLessThan(100);
      expect(s.at(f.ci95![0]) < s.at(0)).toBe(f.sport === "nba");
    }
    render(<HomeResultLines figures={rows} />);
    const strips = screen.getAllByTestId("gap-strip");
    expect(strips).toHaveLength(rows.length);
    expect(strips[0].getAttribute("aria-label")).toContain(rows[0].gap!.toFixed(4));
  });

  it("prints the limit beside the soccer and NBA rows, in both forms, with a link in the detailed one", () => {
    render(<><HomeResultLines figures={headlineFigures()} /><HomeVerdictRows figures={headlineFigures()} /></>);
    for (const name of ["Pregame results", "Pregame against the devigged close"]) {
      const rows = within(screen.getByRole("list", { name })).getAllByRole("listitem").map((l) => l.textContent!);
      expect(rows.filter((r) => /Provisional\./.test(r) && /Soccer/.test(r))).toHaveLength(1);
      expect(rows.filter((r) => /not established as the final price/.test(r) && /NBA/.test(r))).toHaveLength(1);
    }
    expect(screen.getByRole("link", { name: "Known limitations" }).getAttribute("href")).toMatch(/KNOWN_LIMITATIONS\.md$/);
    expect(screen.getByRole("link", { name: "Where the price comes from" }).getAttribute("href")).toMatch(/^\/methodology\/?#devig$/);
  });

  it("the match name comes from the drawn frame's title", () => {
    expect(matchTitle("<svg><title>A 1-0 B, 2 May 2020: one frame</title></svg>")).toBe("A 1-0 B, 2 May 2020");
    expect(() => matchTitle("<svg/>")).toThrow();
    render(<HomePlayers />);
    expect(screen.getByTestId("home-players").textContent).toContain(`From ${matchTitle()}.`);
  });

  it("the soccer fault is still in the record it points to", () => {
    render(<SoccerFault />);
    expect(screen.getByRole("link").getAttribute("href")).toMatch(/docs\/KNOWN_LIMITATIONS\.md$/);
    expect(readFileSync(join(process.cwd(), "../docs/KNOWN_LIMITATIONS.md"), "utf-8")).toMatch(/found 2026-12-27, not yet rerun/);
  });

  it("trails: a lost dot starts a new path, a name counts once a moment, ball and officials stay out", () => {
    const t = parseTrails([
      "h", "1.0,1,A,7,X,1,1", "1.2,1,A,7,X,2,1", "1.4,9,official,,,0,0", "1.6,1,A,7,X,3,1", "1.6,2,A,7,X,4,1", "1.6,ball,,,,5,5", "1.6,3,A,,,6,6",
    ].join("\r\n"));
    expect(t.moments).toBe(4);
    expect(t.paths.map((p) => p.points.length)).toEqual([2, 1, 1, 1]);
    expect(t.players).toEqual([{ team: "A", shirt: "7", name: "X", moments: 3, last: [4, 1] }]);
    expect([t.clubDots, t.namedDots]).toEqual([5, 4]);
    expect(() => parseTrails("h\n1,1,A,7,X,bad,1\n2,1,A,7,X,1,1")).toThrow();
  });

  it("every named player in the public sample is listed with his shirt number", () => {
    const rows = readFileSync(join(process.cwd(), SAMPLE_CSV), "utf-8").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
    const names = new Map(rows.filter((r) => r[4]).map((r) => [r[4], r[3]]));
    render(<HomePlayers />);
    const items = within(screen.getByTestId("home-players")).getAllByRole("listitem").map((l) => l.textContent!);
    expect(items).toHaveLength(names.size);
    for (const [name, shirt] of names) expect(items.some((i) => i.includes(name) && i.startsWith(shirt))).toBe(true);
  });
});
