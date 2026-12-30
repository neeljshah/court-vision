import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getResearchAnalyses } from "@/lib/analytics/researchData";
import { analysisDestinations } from "@/lib/analytics/analysisDestinations";
import ExplainerPage from "./page";

type Destination = { href: string; label: string };
type Essay = {
  slug: string;
  inspector?: Destination;
  next?: Destination[];
};
type SiteManifest = { modules: Array<{ id: string }> };

function readEssays(): Essay[] {
  const raw = readFileSync(
    join(process.cwd(), "public", "data", "explainers", "explainers.json"),
    "utf8"
  );
  return (JSON.parse(raw) as { essays: Essay[] }).essays;
}

function canonicalRoute(href: string): string {
  return href.endsWith("/") ? href : `${href}/`;
}

describe("ExplainerPage", () => {
  it("renders a new guide with inspector, destination, and source links", () => {
    render(<ExplainerPage params={{ slug: "reading-an-atlas-analysis" }} />);

    expect(screen.getByRole("link", { name: "Open the MLB pitch type atlas analysis" })).toHaveAttribute("href", expect.stringContaining("/analytics/research/mlb-pitch-type-atlas-measurements"));
    expect(screen.getByRole("link", { name: "Pitch sequencing" })).toHaveAttribute("href", expect.stringContaining("/analytics/pitch-sequencing"));

    const sources = screen.getByText("Sources").parentElement;
    expect(sources).not.toBeNull();
    expect(
      within(sources as HTMLElement).getAllByRole("link").map((link) => link.getAttribute("href"))
    ).toEqual([
      `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/showcase/atlas_mlb_pitch_manifest.json`,
      `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/showcase/atlas_mlb_pitch_manifest.json`,
      "https://github.com/neeljshah/court-vision/blob/master/webapp/lib/analytics/researchAtlasPacks.ts",
    ]);
  });

  it("keeps every authored destination on a generated public route", () => {
    const manifestRaw = readFileSync(
      join(process.cwd(), "public", "data", "showcase", "site_manifest.json"),
      "utf8"
    );
    const manifest = JSON.parse(manifestRaw) as SiteManifest;
    const fixedRoutes = new Set([
      "/methodology/",
      "/analytics/calibration/",
      "/analytics/score-decomposition/",
      "/analytics/observation-dependence/",
      "/analytics/findings/effective-sample-size/",
      "/analytics/browse/",
      "/analytics/pitch-sequencing/", "/methodology/",
      ...analysisDestinations.map((destination) => `${destination.route}/`),
    ]);
    const researchRoutes = new Set(
      getResearchAnalyses().map((analysis) => `/analytics/research/${analysis.id}/`)
    );
    const moduleRoutes = new Set(
      manifest.modules.map((entry) => `/analytics/m/${entry.id}/`)
    );
    const destinations = readEssays().flatMap((essay) => [
      ...(essay.inspector ? [essay.inspector] : []),
      ...(essay.next || []),
    ]);

    expect(destinations.length).toBeGreaterThan(0);
    for (const destination of destinations) {
      const href = canonicalRoute(destination.href);
      expect(
        fixedRoutes.has(href) || researchRoutes.has(href) || moduleRoutes.has(href),
        destination.href
      ).toBe(true);
    }
  });

  it("shows a guide's subject as a chart from the paper on it, with a link to that paper", () => {
    const papers = new Set(readdirSync(join(process.cwd(), "public", "data", "papers")).map((file) => file.replace(/\.json$/, "")));
    const shown = readEssays().filter((essay) => {
      const { unmount } = render(<ExplainerPage params={{ slug: essay.slug }} />);
      const block = screen.queryByTestId("worked-figure");
      if (block) {
        expect(within(block).getByTestId("paper-key-figure")).toHaveTextContent("Sample.");
        const slug = within(block).getByRole("link", { name: "Read the paper behind this figure" }).getAttribute("href")!.split("/").filter(Boolean).pop()!;
        expect(papers.has(slug), slug).toBe(true);
      }
      unmount();
      return Boolean(block);
    });
    // 11 of 15: the other four have no paper figure drawn from the file they discuss.
    expect(shown).toHaveLength(11);
  });

  it("draws the atlas guide from the manifest the guide quotes", () => {
    const { entries } = JSON.parse(readFileSync(join(process.cwd(), "public", "data", "showcase", "atlas_mlb_pitch_manifest.json"), "utf8")) as { entries: { entity: string; key_numbers: { velo_p50: number } }[] };
    const types = entries.filter((entry) => entry.entity.startsWith("pitch_type:")).sort((a, b) => b.key_numbers.velo_p50 - a.key_numbers.velo_p50);
    expect(types).toHaveLength(19);
    render(<ExplainerPage params={{ slug: "reading-an-atlas-analysis" }} />);
    const figure = screen.getByTestId("atlas-figure");
    expect(figure.querySelectorAll("ol > li")).toHaveLength(types.length);
    const title = within(figure).getByRole("heading", { level: 3 });
    expect(title).toHaveTextContent(`(${types[0].entity.slice(11)}) at ${types[0].key_numbers.velo_p50.toFixed(1)} mph`);
    expect(title).toHaveTextContent(`(${types[18].entity.slice(11)}) at ${types[18].key_numbers.velo_p50.toFixed(1)} mph`);
    expect(figure).toHaveTextContent("Slow Curve (CS)393 pitches, 0.06% of all72.4 mph"); // the row the guide works through
    expect(figure.textContent).not.toMatch(/undefined|NaN/);
  });

  it("gives each new inspector guide a concrete inspector destination", () => {
    const newGuides = new Set([
      "reading-a-score-decomposition-receipt",
      "reading-residual-anatomy-by-state",
      "reading-blowout-timing",
      "reading-adjacent-state-contrasts",
    ]);
    const routes = new Set(analysisDestinations.map((destination) => canonicalRoute(destination.route)));
    const guides = readEssays().filter((essay) => newGuides.has(essay.slug));
    expect(guides).toHaveLength(newGuides.size);
    guides.forEach((essay) => expect(essay.inspector && routes.has(canonicalRoute(essay.inspector.href))).toBe(true));
  });
});
