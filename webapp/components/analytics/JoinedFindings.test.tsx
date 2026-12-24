import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { JoinedFindings } from "./JoinedFindings";
import { joinedFindingTarget } from "@/lib/analytics/related";
import atlas from "@/public/data/showcase/atlas_nba_manifest.json";

describe("JoinedFindings", () => {
  const joins = JSON.parse(readFileSync(join(process.cwd(), "public", "data", "showcase", "entity_joins.json"), "utf8"));
  const players = joins.packs.nba_players.entities;
  const coverage = joins.coverage.nba_players;

  it("puts each measure's own coverage and source period on a mixed player profile", () => {
    const { container } = render(<JoinedFindings pack="nba_players" coverage={coverage}
      profile={atlas.entries.find(entry => entry.entity === "Victor Wembanyama")} items={players.victor_wembanyama.items} />);
    const split = screen.getByText("Team win rate with/without this player").parentElement!;
    expect(split).toHaveTextContent("330 of 482 player profiles show a team split");
    expect(split).toHaveTextContent("2025-26 regular season (through 2026-04-12)");
    expect(split).toHaveTextContent("first through last appearance for the team shown");
    expect(split).not.toHaveTextContent("2023-24");
    const form = screen.getByRole("article", { name: "Change in 10-game form" });
    expect(form).toHaveTextContent("26 of 482 player profiles have a form badge");
    expect(form).toHaveTextContent("2023-24, 2024-25, 2025-26");
    expect(form).not.toHaveTextContent("2026-04-12");
    const box = screen.getByRole("article", { name: "Box Value Index" });
    expect(box).toHaveTextContent("26 of 482 player profiles have a box value badge");
    expect(box).toHaveTextContent("2023-24, 2024-25, 2025-26");
    expect(container).not.toHaveTextContent("Joined onto");
  });

  it("uses the published coverage fields, including the form and split aliases", () => {
    const counts = { n_in_pack: 80, with_without: 52, consistency_badge: 7, form_badge: 9, box_value_badge: 11 };
    const { container } = render(<JoinedFindings pack="nba_players" coverage={counts}
      items={[...players.victor_wembanyama.items, ...players.kevin_durant.items]} />);
    for (const text of ["52 of 80 player profiles show a team split", "7 of 80 player profiles have a consistency badge",
      "9 of 80 player profiles have a form badge", "11 of 80 player profiles have a box value badge"]) {
      expect(container).toHaveTextContent(text);
    }
  });

  it("omits missing or impossible counts without hiding the finding", () => {
    for (const counts of [{}, { n_in_pack: 482 }, { n_in_pack: 0, consistency_badge: 24 },
      { n_in_pack: 482, consistency_badge: 0 }, { n_in_pack: 482, consistency_badge: 483 },
      { n_in_pack: 482, consistency_badge: 3.5 }, { n_in_pack: 482, consistency_badge: NaN }]) {
      const { container, unmount } = render(<JoinedFindings pack="nba_players" coverage={counts as Record<string, number>}
        profile={atlas.entries.find(entry => entry.entity === "Kevin Durant")} items={players.kevin_durant.items} />);
      expect(container).toHaveTextContent("215 qualifying games");
      expect(container).not.toHaveTextContent(/of \d+ player (profiles|cards)/);
      unmount();
    }
  });

  it("withholds the historical ORtg claim on every published NBA team join", () => {
    const teams = Object.values(joins.packs.nba_teams.entities) as Array<{ items: Parameters<typeof JoinedFindings>[0]["items"] }>;
    expect(teams).toHaveLength(30);
    for (const team of teams) {
      const item = team.items.find(row => row.key === "schedule_fatigue_tax")!;
      const { container, unmount } = render(<JoinedFindings pack="nba_teams" coverage={{ n_in_pack: 30 }} items={[item]} />);
      expect(container).not.toHaveTextContent(item.value);
      expect(container).not.toHaveTextContent("pts/100 ORtg");
      expect(container).toHaveTextContent("ORtg estimate withheld");
      expect(container).toHaveTextContent("scoring margin");
      expect(screen.getByRole("link", { name: "Read the full finding" })).toHaveAttribute("href", expect.stringMatching(/^\/analytics\/papers\/rest-load-and-outcomes-nba\/?$/));
      expect(screen.getByRole("link", { name: "Read analysis" })).toBeInTheDocument();
      unmount();
    }
  });
  it("opens the unfiltered schedule analysis when a historical join has no team profile", () => {
    render(<JoinedFindings pack="nba_teams" coverage={{ n_in_pack: 30, schedule_fatigue_tax: 30 }} items={[{
      key: "schedule_fatigue_tax", label: "Schedule Fatigue Tax", value: "Observed value", source_artifact: "scripts/platformkit/analytics_showcase/out/novel_schedule_fatigue_tax.json", confound: "Raw descriptive rows.",
    }]} />);
    expect(screen.getByRole("link", { name: "Read analysis" })).toHaveAttribute("href",
      "/analytics/research/nba-schedule-compression-profile?view=table");
  });

  it("does not invent a target when the artifact is not in the public manifest", () => {
    render(<JoinedFindings pack="nba_teams" coverage={{ n_in_pack: 30 }} items={[{
      key: "unknown", label: "Unknown", value: "Observed value", source_artifact: "out/not_published.json", confound: "No published source.",
    }]} />);
    expect(screen.queryByRole("link", { name: /Read (analysis|source module)/ })).not.toBeInTheDocument();
  });

  it("resolves every published entity join to an analysis before falling back to a module", () => {
    const joins = JSON.parse(readFileSync(join(process.cwd(), "public", "data", "showcase", "entity_joins.json"), "utf8")) as { packs: Record<string, { entities: Record<string, { items: { source_artifact: string }[] }> }> };
    const items = Object.values(joins.packs).flatMap((pack) => Object.values(pack.entities).flatMap((entity) => entity.items));
    const targets = items.map((item) => joinedFindingTarget(item.source_artifact));
    expect(targets).toHaveLength(items.length);
    expect(targets.every((target) => target?.kind === "analysis")).toBe(true);
  });
});
