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

it("states that findings are exploratory unless a pre-registration is shown", () => {
  render(<FindingsIndexPage />);
  expect(screen.getByText("Findings are exploratory unless a pre-registration file, date and hash are shown on the page.")).toBeInTheDocument();
});
