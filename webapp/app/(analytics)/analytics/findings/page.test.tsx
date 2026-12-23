import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import FindingsIndexPage from "./page";
import { findingsIndex } from "@/lib/analytics/findingsIndex";

it("shows derived finding count and per-card publication metadata", () => {
  render(<FindingsIndexPage />);
  // every entry but the retraction one, which links to /evidence/retractions/
  expect(screen.getByText(new RegExp(`^${findingsIndex.length - 1} findings document`))).toBeInTheDocument();
  const first = findingsIndex[0];
  expect(screen.getByText(`as of ${first.asOf!.slice(0, 10)} / ${first.sport}`)).toBeInTheDocument();
  expect(screen.getByText(first.artifactStatus)).toBeInTheDocument();
});

it("states that findings are exploratory unless a pre-registration is shown", () => {
  render(<FindingsIndexPage />);
  expect(screen.getByText("Findings are exploratory unless a pre-registration file, date and hash are shown on the page.")).toBeInTheDocument();
});
