import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import FindingsIndexPage from "./page";
import { findingsIndex } from "@/lib/analytics/findingsIndex";
import { FINDING_SPECS } from "@/components/analytics/findings/findingSpecs";
import { loadArtifact } from "@/lib/showcase.server";

it("shows derived finding count and per-card publication metadata", () => {
  render(<FindingsIndexPage />);
  // every entry but the retraction one, which links to /evidence/retractions/
  expect(screen.getByText(new RegExp(`^${findingsIndex.length - 1} findings document`))).toBeInTheDocument();
  const first = findingsIndex[0];
  expect(screen.getByText(`as of ${first.asOf!.slice(0, 10)} / MLB`)).toBeInTheDocument();
  expect(screen.getByText(first.artifactStatus)).toBeInTheDocument();
});

it("puts each finding's own sentence, limit and sample on its card, under its sport", () => {
  const { container } = render(<FindingsIndexPage />);
  for (const f of findingsIndex) {
    const spec = FINDING_SPECS[f.slug];
    if (!spec) continue;
    const card = screen.getByText(spec.claim).closest("a")!;
    expect(card).toHaveTextContent(`Limit: ${spec.limit}`);
    expect(card.closest("section")).toHaveAttribute("id", f.sport);
  }
  expect(screen.getByText(FINDING_SPECS["effective-sample-size"].claim).closest("a")).toHaveTextContent("Under review. Composed on");
  const parity = loadArtifact("league_parity_index")!;
  expect(screen.getByText(`Sample: ${FINDING_SPECS["league-parity"].n(parity)}`)).toBeInTheDocument();
  for (const a of container.querySelectorAll('nav a[href^="#"]')) expect(container.querySelector(a.getAttribute("href")!)).not.toBeNull();
});

it("prints the comparison behind every finding, read from its data file", () => {
  render(<FindingsIndexPage />);
  for (const f of findingsIndex) {
    const spec = FINDING_SPECS[f.slug];
    if (!spec) continue;
    const line = screen.getByText(spec.claim).closest("a")!.querySelector('[data-role="numbers"]')!;
    expect(line, f.slug).toHaveTextContent(/\d/);
    expect(line.textContent, f.slug).not.toMatch(/undefined|NaN|null,|not published|\[object/);
  }
  // The published "bottom" list runs from high to low, so its last row is the lowest.
  const { bottom } = (loadArtifact("mlb_descriptive_leaderboards") as unknown as { catcher_ooz: { bottom: { name: string; ooz_strike_rate: number }[] } }).catcher_ooz;
  const low = bottom.reduce((x, y) => (y.ooz_strike_rate < x.ooz_strike_rate ? y : x));
  expect(screen.getByText(new RegExp(`runs from ${(low.ooz_strike_rate * 100).toFixed(1)}% \\(${low.name}\\)`))).toBeInTheDocument();
  const { venue } = loadArtifact("soccer_home_advantage") as unknown as { venue: Record<string, { n: number; home_win_rate: number }> };
  expect(screen.getByText(new RegExp(`${(venue.neutral.home_win_rate * 100).toFixed(2)}% of ${venue.neutral.n.toLocaleString("en-US")} at neutral venues`))).toBeInTheDocument();
});

it("states that findings are exploratory unless a pre-registration is shown", () => {
  render(<FindingsIndexPage />);
  expect(screen.getByText("Findings are exploratory unless a pre-registration file, date and hash are shown on the page.")).toBeInTheDocument();
});
