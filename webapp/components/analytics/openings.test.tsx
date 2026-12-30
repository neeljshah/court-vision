// Every paper and every finding opens with three plain sentences, and the two index blocks read
// their counts from the published files.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FINDING_SPECS } from "./findings/findingSpecs";
import { PAPER_OPENINGS } from "./papers/paperOpenings";
import { largestFindings, RejectedStrip, StartFindings } from "./StartHere";

const DATA = join(process.cwd(), "public", "data");
const BANNED = /\bedge\b|\bROI\b|\bprofit|\bbeats?\b|\bmoney\b|bookmaker|sportsbook/i;
const oneSentence = (text: string) => /^[^.?!]+[.?!]$/.test(text.replace(/(\d)\.(\d)/g, "$1$2"));

describe("opening lines", () => {
  it("covers every published paper, with no number typed in", () => {
    const slugs = readdirSync(join(DATA, "papers")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
    expect(Object.keys(PAPER_OPENINGS).sort()).toEqual(slugs.sort());
    for (const [slug, o] of Object.entries(PAPER_OPENINGS)) for (const line of [o.asked, o.found, o.limit]) {
      expect(oneSentence(line), `${slug}: ${line}`).toBe(true);
      expect(line, slug).not.toMatch(/\d/);
      expect(line, slug).not.toMatch(BANNED);
    }
  });

  it("gives every finding a question, one found sentence and one limit", () => {
    for (const [slug, s] of Object.entries(FINDING_SPECS)) {
      expect(s.asked, slug).toMatch(/\?$/);
      for (const line of [s.asked, s.claim, s.limit]) expect(oneSentence(line), `${slug}: ${line}`).toBe(true);
    }
  });
});

describe("index blocks", () => {
  it("starts with the findings on the most distinct games, counted from their files", () => {
    const read = (id: string) => JSON.parse(readFileSync(join(DATA, "showcase", `${id}.json`), "utf8"));
    const top = largestFindings();
    expect(top).toHaveLength(3);
    expect(top[0]).toMatchObject({ slug: "soccer-home-advantage", games: read("soccer_home_advantage").observation_window.n_matches_played });
    expect(top.map((f) => f.games)).toEqual([...largestFindings(99)].map((f) => f.games).sort((a, b) => b - a).slice(0, 3));
    render(<StartFindings />);
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href")!.replace(/\/$/, ""))).toEqual(top.map((f) => `/analytics/findings/${f.slug}`));
  });

  it("prints the rejection counts from the graveyard file", () => {
    const g = JSON.parse(readFileSync(join(DATA, "showcase", "reject_graveyard.json"), "utf8"));
    render(<RejectedStrip />);
    const strip = screen.getByTestId("rejected-strip");
    for (const v of [g.full_history_row_count, g.reject_row_count, g.latest_per_signal_graveyard_count, g.rejects_by_reason_category.asof_reclaim_sweep]) expect(strip).toHaveTextContent(String(v));
    expect(strip).toHaveTextContent(g.cumulative_rejects_over_time.at(-1).date);
  });
});
