// The home page's lower blocks read their counts and dates from the published files.
import { render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import receipts from "@/public/receipts.json";
import survival from "@/public/data/showcase/mechanism_survival.json";
import { HomeRecord } from "./HomeRecord";
import { HomeTour } from "./HomeTour";
import { loadChanges, parseChanges } from "./homeData.server";

const repo = (p: string) => readFileSync(join(process.cwd(), "..", p), "utf-8");

describe("home lower blocks", () => {
  it("tour: three links, each count from its file", () => {
    render(<HomeTour />);
    const items = within(screen.getByTestId("tour")).getAllByRole("listitem").map((l) => l.textContent!);
    const rows = repo("webapp/public/soccer-tracking/sample_output.csv").trim().split("\n").length - 1;
    expect(items).toHaveLength(3);
    expect(items[0]).toContain(`${rows.toLocaleString("en-US")} positions`);
    expect(items[1]).toContain(`${receipts.rows.length} rows`);
    expect(items[2]).toContain(`${survival.overall.n} idea tests`);
  });

  it("withdrew: the count is the canonical list's length, and no withdrawn figure is printed", () => {
    render(<HomeRecord />);
    const tokens: string[] = JSON.parse(repo("docs/evidence/CANONICAL_FIGURES.json")).retracted_tokens;
    expect(tokens).toHaveLength(6);
    const text = document.body.textContent!;
    expect(screen.getByTestId("withdrew").textContent).toContain("I withdrew six headline figures");
    for (const t of tokens) expect(text).not.toContain(t);
    expect(screen.getByRole("link", { name: "Read what I withdrew" })).toHaveAttribute("href", expect.stringMatching(/^\/evidence\/retractions\/?$/));
  });

  it("changed: only the newest month, newest first, with links and dates taken out of the text", () => {
    const md = [
      "# Changelog", "", "## [Unreleased]", "", "### Changed",
      "- **New page (2026-12-24):** see [the page](a.md),", "  wrapped.", "- **Undated:** skipped.",
      "- **Plan:** first checks (2026-12-28).", "", "### Changed (prepared 2026-12-29 and 2026-12-30)",
      "- **[Roadmap](r.md) rewritten:** shorter.", "", "## [0.2.0] - 2026-12-14 -- Work sample", "- **Old (2026-12-01):** not a bullet of Unreleased",
      "", "## [0.1.0] - 2026-09-17 -- Older", "",
    ].join("\r\n");
    expect(parseChanges(md)).toEqual([
      { date: "2026-12-30", title: "Roadmap rewritten", text: "shorter." },
      { date: "2026-12-28", title: "Plan", text: "first checks." },
      { date: "2026-12-24", title: "New page", text: "see the page, wrapped." },
      { date: "2026-12-14", title: "Work sample", text: "Release 0.2.0." },
    ]);
    expect(parseChanges("# Changelog")).toEqual([]);
    const real = loadChanges();
    expect(real.length).toBeGreaterThan(0);
    render(<HomeRecord />);
    expect(within(screen.getByTestId("changed")).getAllByRole("listitem")).toHaveLength(Math.min(real.length, 5));
  });
});
